const crypto = require('crypto');
const db = require('../db/pool');
const { checkCard } = require('../utils/card');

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

// Contact details of the provider are only shown to the traveller who paid (or whose free stay was
// accepted), so agencies, hosts and shops never have their phone numbers exposed to everyone.
const CONTACTS = {
  booking: `
    SELECT b.traveller_id AS owner_id, (b.status IN ('paid', 'completed')) AS unlocked,
           'agency' AS kind, a.name, a.phone, a.telegram, u.email, NULL AS city,
           t.title AS item, b.travel_date::text AS starts, NULL AS delivery
    FROM bookings b JOIN tours t ON t.id = b.tour_id JOIN agencies a ON a.id = t.agency_id
    JOIN users u ON u.id = a.owner_id WHERE b.id = $1`,
  event_booking: `
    SELECT eb.traveller_id AS owner_id, (eb.status = 'paid') AS unlocked,
           'agency' AS kind, a.name, a.phone, a.telegram, u.email, e.city,
           e.title AS item, e.starts_at::text AS starts, NULL AS delivery
    FROM event_bookings eb JOIN events e ON e.id = eb.event_id JOIN agencies a ON a.id = e.agency_id
    JOIN users u ON u.id = a.owner_id WHERE eb.id = $1`,
  stay_request: `
    SELECT r.traveller_id AS owner_id,
           (r.status = 'accepted' AND (h.price_per_night = 0 OR EXISTS (
              SELECT 1 FROM payments p WHERE p.stay_request_id = r.id AND p.status = 'succeeded'))) AS unlocked,
           'host' AS kind, u.full_name AS name, NULL AS phone, NULL AS telegram, u.email, h.city,
           h.title AS item, r.arrival_date::text AS starts, NULL AS delivery
    FROM stay_requests r JOIN homestays h ON h.id = r.homestay_id JOIN users u ON u.id = h.host_id
    WHERE r.id = $1`,
  order: `
    SELECT o.buyer_id AS owner_id, (o.status IN ('paid', 'ready', 'completed')) AS unlocked,
           'shop' AS kind, s.shop_name AS name, s.phone, NULL AS telegram, u.email, s.city,
           'Market order #' || o.id AS item, NULL AS starts, o.delivery_method AS delivery
    FROM orders o
    JOIN LATERAL (SELECT p.seller_id FROM order_items oi JOIN products p ON p.id = oi.product_id
                  WHERE oi.order_id = o.id ORDER BY oi.product_id LIMIT 1) first ON true
    JOIN sellers s ON s.id = first.seller_id JOIN users u ON u.id = s.owner_id
    WHERE o.id = $1`,
};

async function loadContact(targetType, id) {
  const { rows } = await db.query(CONTACTS[targetType], [id]);
  const r = rows[0];
  if (!r) return null;
  return {
    ownerId: r.owner_id, unlocked: r.unlocked,
    kind: r.kind, name: r.name, phone: r.phone, telegram: r.telegram, email: r.email, city: r.city,
    item: r.item, starts: r.starts, delivery: r.delivery,
  };
}

// GET /api/payments/contact?targetType=booking&targetId=12
async function getContact(req, res) {
  const { targetType, targetId } = req.query;
  const c = await loadContact(targetType, Number(targetId));
  if (!c) return res.status(404).json({ error: 'Item not found' });
  if (c.ownerId !== req.user.id) return res.status(403).json({ error: 'This is not your booking' });
  if (!c.unlocked) return res.status(409).json({ error: 'Contact details appear after payment' });
  const last = await db.query(
    `SELECT transaction_ref, card_last4, amount_usd, created_at FROM payments
     WHERE ${TARGETS[targetType].column} = $1 AND status = 'succeeded' ORDER BY created_at DESC LIMIT 1`,
    [Number(targetId)]
  );
  const p = last.rows[0];
  delete c.ownerId;
  delete c.unlocked;
  res.json({
    contact: c,
    payment: p ? { transactionRef: p.transaction_ref, cardLast4: p.card_last4, amountUsd: Number(p.amount_usd), createdAt: p.created_at } : null,
  });
}

function cardExpired(expiry) {
  const [mm, yy] = expiry.split('/').map(Number);
  const firstDayAfterExpiry = new Date(2000 + yy, mm, 1); // month index mm = the following month
  return firstDayAfterExpiry <= new Date();
}

// POST /api/payments
async function pay(req, res) {
  const { targetType, targetId, cardNumber, expiry, cvc } = req.body;
  const target = TARGETS[targetType];
  const digits = cardNumber.replace(/\D/g, '');

  const card = checkCard(digits, cvc);
  if (card.error) return res.status(400).json({ error: card.error });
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
        status: p.status, transactionRef: p.transaction_ref, createdAt: p.created_at, cardBrand: card.brand,
      },
    };
    // After a successful payment the traveller gets the provider's contact details and the next steps
    if (!declined) {
      const c = await loadContact(targetType, item.id);
      if (c) { delete c.ownerId; delete c.unlocked; }
      body.contact = c;
    }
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

module.exports = {
  getContact, pay, listMyPayments, TARGET_TYPES: Object.keys(TARGETS) };
