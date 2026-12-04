const { matchedData } = require('express-validator');
const db = require('../db/pool');

const SORTS = {
  newest: 'h.created_at DESC',
  price_asc: 'h.price_per_night ASC',
  price_desc: 'h.price_per_night DESC',
};

const STAY_SELECT = `
  SELECT h.id, h.title, h.country, h.city, h.room_type, h.price_per_night, h.max_guests,
         h.description, h.image_url, h.is_active, h.created_at,
         u.id AS host_id, u.full_name AS host_name
  FROM homestays h
  JOIN users u ON u.id = h.host_id`;

function toStay(row) {
  return {
    id: row.id,
    title: row.title,
    country: row.country,
    city: row.city,
    roomType: row.room_type,
    pricePerNight: Number(row.price_per_night),
    maxGuests: row.max_guests,
    description: row.description,
    imageUrl: row.image_url,
    isActive: row.is_active,
    host: { id: row.host_id, name: row.host_name },
    createdAt: row.created_at,
  };
}

function toRequest(row) {
  return {
    id: row.id,
    status: row.status,
    arrivalDate: row.arrival_date,
    nights: row.nights,
    guests: row.guests,
    message: row.message,
    hostReply: row.host_reply,
    // the total is calculated, not stored: nights x price (0 for free stays)
    totalUsd: Number(row.price_per_night) * row.nights,
    isPaid: row.is_paid,
    stay: { id: row.homestay_id, title: row.stay_title, city: row.city, imageUrl: row.image_url },
    traveller: row.traveller_name ? { id: row.traveller_id, name: row.traveller_name } : undefined,
    host: row.host_name ? { id: row.host_id, name: row.host_name } : undefined,
    createdAt: row.created_at,
  };
}

// GET /api/stays  (public: active listings only)
async function listStays(req, res) {
  // Express 5 makes req.query read-only, so the validated + converted values
  // (numbers, booleans) are read with matchedData() instead.
  const filters = matchedData(req, { locations: ['query'] });
  const { q, country, city, roomType, guests, maxPrice, free } = filters;
  const page = filters.page || 1;
  const limit = filters.limit || 12;

  const where = ['h.is_active = true'];
  const params = [];
  const add = (sql, value) => { params.push(value); where.push(sql.replaceAll('?', `$${params.length}`)); };

  if (q) add('(h.title ILIKE ? OR h.city ILIKE ? OR h.country ILIKE ?)', `%${q}%`);
  if (country) add('h.country ILIKE ?', country);
  if (city) add('h.city ILIKE ?', city);
  if (roomType) add('h.room_type = ?', roomType);
  if (guests) add('h.max_guests >= ?', guests);
  if (maxPrice !== undefined) add('h.price_per_night <= ?', maxPrice);
  if (free === true) where.push('h.price_per_night = 0');

  const whereSql = `WHERE ${where.join(' AND ')}`;
  const orderSql = SORTS[filters.sort] || SORTS.newest;

  const countResult = await db.query(`SELECT COUNT(*)::int AS total FROM homestays h ${whereSql}`, params);
  const { rows } = await db.query(
    `${STAY_SELECT} ${whereSql} ORDER BY ${orderSql}, h.id
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, (page - 1) * limit]
  );
  const total = countResult.rows[0].total;
  res.json({ stays: rows.map(toStay), page, limit, total, totalPages: Math.ceil(total / limit) });
}

// GET /api/stays/mine  (the logged-in host's own listings, including inactive ones)
async function listMyStays(req, res) {
  const { rows } = await db.query(
    `${STAY_SELECT} WHERE h.host_id = $1 ORDER BY h.created_at DESC`,
    [req.user.id]
  );
  res.json({ stays: rows.map(toStay) });
}

// GET /api/stays/:id  (inactive listings are visible only to the host or an admin)
async function getStay(req, res) {
  const { rows } = await db.query(`${STAY_SELECT} WHERE h.id = $1`, [req.params.id]);
  const row = rows[0];
  if (!row) return res.status(404).json({ error: 'Stay not found' });
  if (!row.is_active) {
    const allowed = req.user && (req.user.role === 'admin' || req.user.id === row.host_id);
    if (!allowed) return res.status(404).json({ error: 'Stay not found' });
  }
  res.json({ stay: toStay(row) });
}

// POST /api/stays  (any traveller becomes a host by listing a place)
async function createStay(req, res) {
  const s = req.body;
  const { rows } = await db.query(
    `INSERT INTO homestays (host_id, title, country, city, room_type, price_per_night,
                            max_guests, description, image_url, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING id`,
    [req.user.id, s.title, s.country, s.city, s.roomType, s.pricePerNight, s.maxGuests,
     s.description || null, s.imageUrl || null, s.isActive]
  );
  const created = await db.query(`${STAY_SELECT} WHERE h.id = $1`, [rows[0].id]);
  res.status(201).json({ stay: toStay(created.rows[0]) });
}

// Checks that the stay exists and belongs to the user (or the user is admin)
async function loadEditableStay(req, res) {
  const { rows } = await db.query('SELECT id, host_id FROM homestays WHERE id = $1', [req.params.id]);
  const stay = rows[0];
  if (!stay) { res.status(404).json({ error: 'Stay not found' }); return null; }
  if (req.user.role !== 'admin' && stay.host_id !== req.user.id) {
    res.status(403).json({ error: 'You can only change your own listings' });
    return null;
  }
  return stay;
}

// PUT /api/stays/:id
async function updateStay(req, res) {
  const stay = await loadEditableStay(req, res);
  if (!stay) return;
  const s = req.body;
  await db.query(
    `UPDATE homestays SET title = $1, country = $2, city = $3, room_type = $4, price_per_night = $5,
            max_guests = $6, description = $7, image_url = $8, is_active = $9
     WHERE id = $10`,
    [s.title, s.country, s.city, s.roomType, s.pricePerNight, s.maxGuests,
     s.description || null, s.imageUrl || null, s.isActive, stay.id]
  );
  const updated = await db.query(`${STAY_SELECT} WHERE h.id = $1`, [stay.id]);
  res.json({ stay: toStay(updated.rows[0]) });
}

// DELETE /api/stays/:id  (blocked if the listing has requests: ON DELETE RESTRICT)
async function deleteStay(req, res) {
  const stay = await loadEditableStay(req, res);
  if (!stay) return;
  try {
    await db.query('DELETE FROM homestays WHERE id = $1', [stay.id]);
  } catch (err) {
    if (err.code === '23503') {
      return res.status(409).json({ error: 'This listing has stay requests. Deactivate it instead of deleting it.' });
    }
    throw err;
  }
  res.status(204).end();
}

// ---------- Stay requests ----------

const REQUEST_SELECT = `
  SELECT r.id, r.status, r.arrival_date, r.nights, r.guests, r.message, r.host_reply, r.created_at,
         r.homestay_id, h.title AS stay_title, h.city, h.image_url, h.price_per_night,
         r.traveller_id, t.full_name AS traveller_name,
         h.host_id, hu.full_name AS host_name,
         EXISTS (SELECT 1 FROM payments p WHERE p.stay_request_id = r.id AND p.status = 'succeeded') AS is_paid
  FROM stay_requests r
  JOIN homestays h ON h.id = r.homestay_id
  JOIN users t  ON t.id  = r.traveller_id
  JOIN users hu ON hu.id = h.host_id`;

// POST /api/stays/:id/requests  (traveller asks to stay)
async function createRequest(req, res) {
  const { rows } = await db.query('SELECT id, host_id, max_guests, is_active FROM homestays WHERE id = $1', [req.params.id]);
  const stay = rows[0];
  if (!stay || !stay.is_active) return res.status(404).json({ error: 'Stay not found' });
  if (stay.host_id === req.user.id) {
    return res.status(400).json({ error: 'You cannot request a stay at your own place' });
  }
  const { arrivalDate, nights, guests, message } = req.body;
  if (guests > stay.max_guests) {
    return res.status(400).json({ error: `This place hosts at most ${stay.max_guests} guests` });
  }
  const open = await db.query(
    `SELECT 1 FROM stay_requests WHERE homestay_id = $1 AND traveller_id = $2 AND status = 'pending'`,
    [stay.id, req.user.id]
  );
  if (open.rows.length) {
    return res.status(409).json({ error: 'You already have a pending request for this place' });
  }
  const inserted = await db.query(
    `INSERT INTO stay_requests (homestay_id, traveller_id, arrival_date, nights, guests, message)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [stay.id, req.user.id, arrivalDate, nights, guests, message || null]
  );
  const created = await db.query(`${REQUEST_SELECT} WHERE r.id = $1`, [inserted.rows[0].id]);
  res.status(201).json({ request: toRequest(created.rows[0]) });
}

// GET /api/stays/requests/mine  (requests the traveller has sent)
async function listMyRequests(req, res) {
  const { rows } = await db.query(`${REQUEST_SELECT} WHERE r.traveller_id = $1 ORDER BY r.created_at DESC`, [req.user.id]);
  res.json({ requests: rows.map((r) => ({ ...toRequest(r), traveller: undefined })) });
}

// GET /api/stays/requests/incoming  (requests for the host's listings)
async function listIncomingRequests(req, res) {
  const { rows } = await db.query(`${REQUEST_SELECT} WHERE h.host_id = $1 ORDER BY r.created_at DESC`, [req.user.id]);
  res.json({ requests: rows.map((r) => ({ ...toRequest(r), host: undefined })) });
}

// PATCH /api/stays/requests/:requestId
//   host:      { status: 'accepted' | 'declined', hostReply }   (only while pending)
//   traveller: { status: 'cancelled' }                          (while pending or accepted)
async function updateRequest(req, res) {
  const { rows } = await db.query(`${REQUEST_SELECT} WHERE r.id = $1`, [req.params.requestId]);
  const r = rows[0];
  if (!r) return res.status(404).json({ error: 'Request not found' });

  const { status, hostReply } = req.body;
  const isHost = r.host_id === req.user.id;
  const isTraveller = r.traveller_id === req.user.id;

  if (status === 'accepted' || status === 'declined') {
    if (!isHost) return res.status(403).json({ error: 'Only the host can answer this request' });
    if (r.status !== 'pending') return res.status(409).json({ error: `This request is already ${r.status}` });
  } else if (status === 'cancelled') {
    if (!isTraveller) return res.status(403).json({ error: 'Only the traveller can cancel this request' });
    if (!['pending', 'accepted'].includes(r.status)) {
      return res.status(409).json({ error: `This request is already ${r.status}` });
    }
  }

  await db.query(
    'UPDATE stay_requests SET status = $1, host_reply = COALESCE($2, host_reply) WHERE id = $3',
    [status, hostReply || null, r.id]
  );
  const updated = await db.query(`${REQUEST_SELECT} WHERE r.id = $1`, [r.id]);
  res.json({ request: toRequest(updated.rows[0]) });
}

module.exports = {
  listStays, listMyStays, getStay, createStay, updateStay, deleteStay,
  createRequest, listMyRequests, listIncomingRequests, updateRequest,
};
