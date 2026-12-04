const crypto = require('crypto');
const db = require('../db/pool');
const { isValidLuhn } = require('../utils/luhn');

// SIMULATION ONLY: no money moves and no card data is stored except the last 4 digits.
// Card numbers ending in 0002 are always declined, to demonstrate the failure path.
const DECLINE_SUFFIX = '0002';

// What can be paid for, and how to find its owner, amount and payable status.
// The amount is always calculated from the database, never sent by the browser.
const TARGETS = {
  booking: {
    column: 'booking_id',
    load: `SELECT b.id, b.traveller_id AS owner_id, b.status, b.total_usd AS amount
           FROM bookings b WHERE b.id = $1 FOR UPDATE`,
    payable: (row) => row.status === 'pending',
    markPaid: "UPDATE bookings SET status = 'paid' WHERE id = $1",
  },
  stay_request: {
    column: 'stay_request_id',
    load: `SELECT r.id, r.traveller_id AS owner_id, r.status,
                  (h.price_per_night * r.nights) AS amount,
                  EXISTS (SELECT 1 FROM payments p WHERE p.stay_request_id = r.id
                          AND p.status = 'succeeded') AS already_paid
           FROM stay_requests r JOIN homestays h ON h.id = r.homestay_id
           WHERE r.id = $1 FOR UPDATE OF r`,
    payable: (row) => row.status === 'accepted' && !row.already_paid,
    markPaid: null, // the request stays "accepted"; the succeeded payment row records it
  },
  event_booking: {
    column: 'event_booking_id',
    load: `SELECT e.id, e.traveller_id AS owner_id, e.status, e.total_usd AS amount
           FROM event_bookings e WHERE e.id = $1 FOR UPDATE`,
    payable: (row) => row.status === 'pending',
    markPaid: "UPDATE event_bookings SET status = 'paid' WHERE id = $1",
  },
  order: {
    column: 'order_id',
    load: `SELECT o.id, o.buyer_id AS owner_id, o.status, o.total_usd AS amount
           FROM orders o WHERE o.id = $1 FOR UPDATE`,
    payable: (row) => row.status === 'pending',
    markPaid: "UPDATE orders SET status = 'paid' WHERE id = $1",
  },
};

function cardExpired(expiry) {
  const [mm, yy] = expiry.split('/').map(Number);
  const firstDayAfterExpiry = new Date(2000 + yy, mm, 1); // month index mm = the following month
  return firstDayAfterExpiry <= new Date();
}

// POST /api/payments
async function pay(req, res) {
  const { targetType, targetId, cardNumber, expiry } = req.body;
  const target = TARGETS[targetType];
  const digits = cardNumber.replace(/\D/g, '');

  if (!isValidLuhn(digits)) return res.status(400).json({ error: 'Card number is not valid' });
  if (cardExpired(expiry)) return res.status(400).json({ error: 'Card has expired' });

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    // FOR UPDATE locks the row, so two clicks on "Pay" cannot pay twice at the same time.
    const { rows } = await client.query(target.load, [targetId]);
    const item = rows[0];
    let problem = null;
    if (!item) problem = [404, 'Item not found'];
    else if (item.owner_id !== req.user.id) problem = [403, 'You can only pay for your own bookings and orders'];
    else if (!target.payable(item)) problem = [409, 'This item cannot be paid in its current state'];
    else if (Number(item.amount) <= 0) problem = [409, 'Nothing to pay: this stay is free'];
    if (problem) {
      await client.query('ROLLBACK');
      return res.status(problem[0]).json({ error: problem[1] });
    }

    const declined = digits.endsWith(DECLINE_SUFFIX);
    const transactionRef = `SRH-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;

    const payment = await client.query(
      `INSERT INTO payments (${target.column}, amount_usd, card_last4, status, transaction_ref)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, amount_usd, card_last4, status, transaction_ref, created_at`,
      [item.id, Number(item.amount), digits.slice(-4), declined ? 'declined' : 'succeeded', transactionRef]
    );
    if (!declined && target.markPaid) await client.query(target.markPaid, [item.id]);
    await client.query('COMMIT');

    const p = payment.rows[0];
    const body = {
      payment: {
        id: p.id, amountUsd: Number(p.amount_usd), cardLast4: p.card_last4,
        status: p.status, transactionRef: p.transaction_ref, createdAt: p.created_at,
      },
    };
    if (declined) return res.status(402).json({ error: 'Payment declined by the bank (test card)', ...body });
    res.status(201).json(body);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// GET /api/payments/mine
async function listMyPayments(req, res) {
  const { rows } = await db.query(
    `SELECT p.id, p.amount_usd, p.card_last4, p.status, p.transaction_ref, p.created_at,
            CASE WHEN p.booking_id IS NOT NULL THEN 'booking'
                 WHEN p.stay_request_id IS NOT NULL THEN 'stay_request'
                 WHEN p.event_booking_id IS NOT NULL THEN 'event_booking'
                 ELSE 'order' END AS target_type,
            COALESCE(p.booking_id, p.stay_request_id, p.event_booking_id, p.order_id) AS target_id
     FROM payments p
     LEFT JOIN bookings b       ON b.id = p.booking_id
     LEFT JOIN stay_requests s  ON s.id = p.stay_request_id
     LEFT JOIN event_bookings e ON e.id = p.event_booking_id
     LEFT JOIN orders o         ON o.id = p.order_id
     WHERE COALESCE(b.traveller_id, s.traveller_id, e.traveller_id, o.buyer_id) = $1
     ORDER BY p.created_at DESC`,
    [req.user.id]
  );
  res.json({
    payments: rows.map((p) => ({
      id: p.id, amountUsd: Number(p.amount_usd), cardLast4: p.card_last4, status: p.status,
      transactionRef: p.transaction_ref, targetType: p.target_type, targetId: p.target_id,
      createdAt: p.created_at,
    })),
  });
}

module.exports = { pay, listMyPayments, TARGET_TYPES: Object.keys(TARGETS) };
