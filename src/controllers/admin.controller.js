// Admin panel API. Every route is protected by requireAuth + requireRole('admin') in admin.routes.js.
const { matchedData } = require('express-validator');
const db = require('../db/pool');

const num = (v) => (v == null ? 0 : Number(v));

// GET /api/admin/stats  - numbers for the overview tiles
async function getStats(req, res) {
  const { rows } = await db.query(`
    SELECT
      (SELECT COUNT(*) FROM users)                                        AS users,
      (SELECT COUNT(*) FROM users WHERE role = 'traveller')               AS travellers,
      (SELECT COUNT(DISTINCT host_id) FROM homestays)                     AS hosts,
      (SELECT COUNT(*) FROM agencies WHERE status = 'approved')           AS agencies,
      (SELECT COUNT(*) FROM sellers  WHERE status = 'approved')           AS sellers,
      (SELECT COUNT(*) FROM agencies WHERE status = 'pending')
        + (SELECT COUNT(*) FROM sellers WHERE status = 'pending')         AS pending,
      (SELECT COUNT(*) FROM tours WHERE is_published)                     AS tours,
      (SELECT COUNT(*) FROM homestays WHERE is_active)                    AS stays,
      (SELECT COUNT(*) FROM events WHERE is_published AND starts_at > now()) AS events,
      (SELECT COUNT(*) FROM products WHERE is_published)                  AS products,
      (SELECT COUNT(*) FROM payments WHERE status = 'succeeded')          AS payments,
      (SELECT COUNT(*) FROM payments WHERE status = 'declined')           AS declined,
      (SELECT COALESCE(SUM(amount_usd), 0) FROM payments WHERE status = 'succeeded') AS revenue,
      (SELECT COUNT(*) FROM reviews)                                      AS reviews
  `);
  const s = rows[0];
  const stats = {};
  for (const key of Object.keys(s)) stats[key] = num(s[key]);

  // Revenue split by what was paid for (one payment row points to exactly one target)
  const split = await db.query(`
    SELECT CASE WHEN booking_id IS NOT NULL THEN 'Tours'
                WHEN stay_request_id IS NOT NULL THEN 'Stays'
                WHEN event_booking_id IS NOT NULL THEN 'Events'
                ELSE 'Market' END AS source,
           COUNT(*) AS count, SUM(amount_usd) AS total
    FROM payments WHERE status = 'succeeded'
    GROUP BY 1 ORDER BY 3 DESC`);
  stats.revenueBySource = split.rows.map((r) => ({ source: r.source, count: num(r.count), total: num(r.total) }));
  res.json({ stats });
}

// GET /api/admin/partners?type=agency|seller&status=pending
async function listPartners(req, res) {
  const { type = 'agency', status } = matchedData(req, { locations: ['query'] });
  const table = type === 'seller' ? 'sellers' : 'agencies';      // whitelisted, never user text
  const nameCol = type === 'seller' ? 'p.shop_name' : 'p.name';
  const extra = type === 'seller'
    ? `p.city AS city, (SELECT COUNT(*) FROM products x WHERE x.seller_id = p.id) AS items`
    : `p.telegram AS telegram, (SELECT COUNT(*) FROM tours x WHERE x.agency_id = p.id)
         + (SELECT COUNT(*) FROM events e WHERE e.agency_id = p.id) AS items`;
  const params = [];
  let where = '';
  if (status) { params.push(status); where = 'WHERE p.status = $1'; }

  const { rows } = await db.query(
    `SELECT p.id, ${nameCol} AS name, p.phone, p.status, p.created_at, ${extra},
            u.full_name AS owner_name, u.email AS owner_email
     FROM ${table} p JOIN users u ON u.id = p.owner_id
     ${where}
     ORDER BY (p.status = 'pending') DESC, p.created_at DESC`,
    params
  );
  res.json({
    partners: rows.map((r) => ({
      id: r.id, type, name: r.name, phone: r.phone, city: r.city || null, telegram: r.telegram || null,
      status: r.status, items: num(r.items), createdAt: r.created_at,
      owner: { name: r.owner_name, email: r.owner_email },
    })),
  });
}

// PATCH /api/admin/agencies/:id  or  /api/admin/sellers/:id   body: { status }
function setPartnerStatus(type) {
  const table = type === 'seller' ? 'sellers' : 'agencies';
  return async (req, res) => {
    const { rows } = await db.query(
      `UPDATE ${table} SET status = $1 WHERE id = $2 RETURNING id, status`,
      [req.body.status, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: `${type === 'seller' ? 'Seller' : 'Agency'} not found` });
    res.json({ id: rows[0].id, status: rows[0].status });
  };
}

// GET /api/admin/users?q=&role=&page=&limit=
async function listUsers(req, res) {
  // Express 5 makes req.query read-only, so the validated + converted values come from matchedData
  const { q, role, page = 1, limit = 20 } = matchedData(req, { locations: ['query'] });
  const where = [];
  const params = [];
  if (q) { params.push(`%${q}%`); where.push(`(u.full_name ILIKE $${params.length} OR u.email ILIKE $${params.length})`); }
  if (role === 'host') where.push('EXISTS (SELECT 1 FROM homestays h WHERE h.host_id = u.id)');
  else if (role) { params.push(role); where.push(`u.role = $${params.length}`); }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const total = await db.query(`SELECT COUNT(*) FROM users u ${whereSql}`, params);
  params.push(limit, (page - 1) * limit);
  const { rows } = await db.query(
    `SELECT u.id, u.full_name, u.email, u.role, u.created_at,
            EXISTS (SELECT 1 FROM homestays h WHERE h.host_id = u.id) AS is_host,
            (SELECT COUNT(*) FROM bookings b WHERE b.traveller_id = u.id)
              + (SELECT COUNT(*) FROM event_bookings e WHERE e.traveller_id = u.id)
              + (SELECT COUNT(*) FROM orders o WHERE o.buyer_id = u.id) AS activity
     FROM users u ${whereSql}
     ORDER BY u.created_at DESC, u.id DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  res.json({
    total: num(total.rows[0].count), page, limit,
    users: rows.map((r) => ({
      id: r.id, name: r.full_name, email: r.email, role: r.role, isHost: r.is_host,
      activity: num(r.activity), createdAt: r.created_at,
    })),
  });
}

// DELETE /api/admin/users/:id
async function deleteUser(req, res) {
  if (Number(req.params.id) === req.user.id) return res.status(409).json({ error: 'You cannot delete your own account' });
  const { rows } = await db.query('SELECT role FROM users WHERE id = $1', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'User not found' });
  if (rows[0].role === 'admin') return res.status(409).json({ error: 'Admin accounts cannot be deleted here' });
  // Keep the money trail: a user with any payment cannot be deleted (their bookings and
  // payments would cascade away). Hosts/agencies whose listings were booked are also blocked
  // by ON DELETE RESTRICT, which the error handler turns into a 409.
  const paid = await db.query(
    `SELECT 1 FROM payments p
     LEFT JOIN bookings b        ON b.id = p.booking_id
     LEFT JOIN stay_requests s   ON s.id = p.stay_request_id
     LEFT JOIN event_bookings eb ON eb.id = p.event_booking_id
     LEFT JOIN orders o          ON o.id = p.order_id
     WHERE $1 IN (b.traveller_id, s.traveller_id, eb.traveller_id, o.buyer_id) LIMIT 1`,
    [req.params.id]
  );
  if (paid.rows[0]) return res.status(409).json({ error: 'This user has payment history and cannot be deleted' });
  await db.query('DELETE FROM users WHERE id = $1', [req.params.id]);
  res.status(204).end();
}

// Content moderation: one whitelist decides table, title column, owner and the "visible" column
const CONTENT = {
  tours: {
    visible: 'is_published',
    sql: `SELECT t.id, t.title, t.country AS place, t.price_usd AS price, t.image_url, t.is_published AS visible,
                 t.created_at, a.name AS owner FROM tours t JOIN agencies a ON a.id = t.agency_id`,
    search: 't.title',
  },
  events: {
    visible: 'is_published',
    sql: `SELECT e.id, e.title, e.city AS place, e.price_usd AS price, e.image_url, e.is_published AS visible,
                 e.created_at, a.name AS owner FROM events e JOIN agencies a ON a.id = e.agency_id`,
    search: 'e.title',
  },
  products: {
    visible: 'is_published',
    sql: `SELECT p.id, p.title, s.city AS place, p.price_usd AS price, p.image_url, p.is_published AS visible,
                 p.created_at, s.shop_name AS owner FROM products p JOIN sellers s ON s.id = p.seller_id`,
    search: 'p.title',
  },
  stays: {
    visible: 'is_active',
    table: 'homestays',
    sql: `SELECT h.id, h.title, h.city || ', ' || h.country AS place, h.price_per_night AS price, h.image_url,
                 h.is_active AS visible, h.created_at, u.full_name AS owner FROM homestays h JOIN users u ON u.id = h.host_id`,
    search: 'h.title',
  },
};

// GET /api/admin/content/:type?q=
async function listContent(req, res) {
  const c = CONTENT[req.params.type];
  const { q } = matchedData(req, { locations: ['query'] });
  const params = [];
  let where = '';
  if (q) { params.push(`%${q}%`); where = `WHERE ${c.search} ILIKE $1`; }
  const { rows } = await db.query(`${c.sql} ${where} ORDER BY 7 DESC LIMIT 100`, params);
  res.json({
    items: rows.map((r) => ({
      id: r.id, title: r.title, place: r.place, price: num(r.price), imageUrl: r.image_url,
      visible: r.visible, owner: r.owner, createdAt: r.created_at,
    })),
  });
}

// PATCH /api/admin/content/:type/:id   body: { visible }
async function setContentVisibility(req, res) {
  const c = CONTENT[req.params.type];
  const table = c.table || req.params.type;
  const { rows } = await db.query(
    `UPDATE ${table} SET ${c.visible} = $1 WHERE id = $2 RETURNING id, ${c.visible} AS visible`,
    [req.body.visible, req.params.id]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Item not found' });
  res.json({ id: rows[0].id, visible: rows[0].visible });
}

// GET /api/admin/reviews  - newest reviews with tour and author, lowest rating first option
async function listReviews(req, res) {
  const order = matchedData(req, { locations: ['query'] }).sort === 'lowest' ? 'r.rating ASC, r.created_at DESC' : 'r.created_at DESC';
  const { rows } = await db.query(
    `SELECT r.id, r.rating, r.comment, r.created_at, t.id AS tour_id, t.title AS tour_title,
            u.full_name AS author, u.email AS author_email
     FROM reviews r
     JOIN bookings b ON b.id = r.booking_id
     JOIN tours t ON t.id = b.tour_id
     JOIN users u ON u.id = b.traveller_id
     ORDER BY ${order} LIMIT 100`
  );
  res.json({
    reviews: rows.map((r) => ({
      id: r.id, rating: r.rating, comment: r.comment, createdAt: r.created_at,
      tour: { id: r.tour_id, title: r.tour_title }, author: { name: r.author, email: r.author_email },
    })),
  });
}

// DELETE /api/admin/reviews/:id
async function deleteReview(req, res) {
  const { rowCount } = await db.query('DELETE FROM reviews WHERE id = $1', [req.params.id]);
  if (!rowCount) return res.status(404).json({ error: 'Review not found' });
  res.status(204).end();
}

// GET /api/admin/payments  - latest 50 payments (only last 4 card digits are ever stored)
async function listPayments(req, res) {
  const { rows } = await db.query(
    `SELECT p.id, p.amount_usd, p.card_last4, p.status, p.transaction_ref, p.created_at,
            CASE WHEN p.booking_id IS NOT NULL THEN 'Tour'
                 WHEN p.stay_request_id IS NOT NULL THEN 'Stay'
                 WHEN p.event_booking_id IS NOT NULL THEN 'Event' ELSE 'Market' END AS source,
            u.full_name AS payer
     FROM payments p
     LEFT JOIN bookings b        ON b.id = p.booking_id
     LEFT JOIN stay_requests s   ON s.id = p.stay_request_id
     LEFT JOIN event_bookings eb ON eb.id = p.event_booking_id
     LEFT JOIN orders o          ON o.id = p.order_id
     LEFT JOIN users u ON u.id = COALESCE(b.traveller_id, s.traveller_id, eb.traveller_id, o.buyer_id)
     ORDER BY p.created_at DESC LIMIT 50`
  );
  res.json({
    payments: rows.map((r) => ({
      id: r.id, amountUsd: num(r.amount_usd), cardLast4: r.card_last4, status: r.status,
      reference: r.transaction_ref, source: r.source, payer: r.payer, createdAt: r.created_at,
    })),
  });
}

module.exports = {
  getStats, listPartners, setAgencyStatus: setPartnerStatus('agency'), setSellerStatus: setPartnerStatus('seller'),
  listUsers, deleteUser, listContent, setContentVisibility, listReviews, deleteReview, listPayments,
  CONTENT_TYPES: Object.keys(CONTENT),
};
