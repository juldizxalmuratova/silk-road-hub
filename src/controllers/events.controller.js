const { matchedData } = require('express-validator');
const db = require('../db/pool');

const SORTS = { soonest: 'e.starts_at ASC', price_asc: 'e.price_usd ASC', price_desc: 'e.price_usd DESC' };

// Tickets that hold a seat: pending (waiting for payment) and paid. Cancelled ones free the seat.
const SOLD = `(SELECT COALESCE(SUM(eb.tickets), 0)::int FROM event_bookings eb
               WHERE eb.event_id = e.id AND eb.status IN ('pending', 'paid'))`;

const EVENT_SELECT = `
  SELECT e.id, e.title, e.category, e.city, e.starts_at, e.hours, e.price_usd, e.capacity,
         e.description, e.image_url, e.is_published, e.created_at,
         a.id AS agency_id, a.name AS agency_name, ${SOLD} AS sold
  FROM events e
  JOIN agencies a ON a.id = e.agency_id`;

function toEvent(r) {
  return {
    id: r.id, title: r.title, category: r.category, city: r.city, startsAt: r.starts_at,
    hours: Number(r.hours), priceUsd: Number(r.price_usd), capacity: r.capacity,
    ticketsLeft: Math.max(r.capacity - r.sold, 0), description: r.description, imageUrl: r.image_url,
    isPublished: r.is_published, agency: { id: r.agency_id, name: r.agency_name }, createdAt: r.created_at,
  };
}

async function findMyAgency(userId) {
  const { rows } = await db.query('SELECT id, status FROM agencies WHERE owner_id = $1', [userId]);
  return rows[0];
}

// GET /api/events  (public: upcoming, published events of approved agencies)
async function listEvents(req, res) {
  const f = matchedData(req, { locations: ['query'] });
  const page = f.page || 1;
  const limit = f.limit || 12;
  const where = ["e.is_published = true", "a.status = 'approved'", 'e.starts_at > now()'];
  const params = [];
  const add = (sql, value) => { params.push(value); where.push(sql.replaceAll('?', `$${params.length}`)); };
  if (f.q) add('(e.title ILIKE ? OR e.description ILIKE ? OR e.city ILIKE ?)', `%${f.q}%`);
  if (f.category) add('e.category = ?', f.category);
  if (f.city) add('e.city ILIKE ?', f.city);

  const whereSql = `WHERE ${where.join(' AND ')}`;
  const total = (await db.query(`SELECT COUNT(*)::int AS n FROM events e JOIN agencies a ON a.id = e.agency_id ${whereSql}`, params)).rows[0].n;
  const { rows } = await db.query(
    `${EVENT_SELECT} ${whereSql} ORDER BY ${SORTS[f.sort] || SORTS.soonest}, e.id
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, (page - 1) * limit]
  );
  res.json({ events: rows.map(toEvent), page, limit, total, totalPages: Math.ceil(total / limit) });
}

// GET /api/events/mine  (agency: own events, including drafts and past ones)
async function listMyEvents(req, res) {
  const agency = await findMyAgency(req.user.id);
  if (!agency) return res.status(403).json({ error: 'You do not have an agency profile' });
  const { rows } = await db.query(`${EVENT_SELECT} WHERE e.agency_id = $1 ORDER BY e.starts_at DESC`, [agency.id]);
  res.json({ agencyStatus: agency.status, events: rows.map(toEvent) });
}

// GET /api/events/:id
async function getEvent(req, res) {
  const { rows } = await db.query(`${EVENT_SELECT} WHERE e.id = $1`, [req.params.id]);
  const row = rows[0];
  if (!row) return res.status(404).json({ error: 'Event not found' });
  if (!row.is_published) {
    const owner = req.user && (await findMyAgency(req.user.id));
    const allowed = req.user && (req.user.role === 'admin' || (owner && owner.id === row.agency_id));
    if (!allowed) return res.status(404).json({ error: 'Event not found' });
  }
  res.json({ event: toEvent(row) });
}

// POST /api/events  (approved agencies)
async function createEvent(req, res) {
  const agency = await findMyAgency(req.user.id);
  if (!agency) return res.status(403).json({ error: 'You do not have an agency profile' });
  if (agency.status !== 'approved') return res.status(403).json({ error: 'Your agency is waiting for admin approval' });
  const b = req.body;
  const { rows } = await db.query(
    `INSERT INTO events (agency_id, title, category, city, starts_at, hours, price_usd, capacity, description, image_url, is_published)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id`,
    [agency.id, b.title, b.category, b.city, b.startsAt, b.hours, b.priceUsd, b.capacity, b.description || null, b.imageUrl || null, b.isPublished]
  );
  const created = await db.query(`${EVENT_SELECT} WHERE e.id = $1`, [rows[0].id]);
  res.status(201).json({ event: toEvent(created.rows[0]) });
}

async function loadEditableEvent(req, res) {
  const { rows } = await db.query(
    'SELECT e.id, a.owner_id, ' + SOLD + ' AS sold FROM events e JOIN agencies a ON a.id = e.agency_id WHERE e.id = $1',
    [req.params.id]
  );
  const ev = rows[0];
  if (!ev) { res.status(404).json({ error: 'Event not found' }); return null; }
  if (req.user.role !== 'admin' && ev.owner_id !== req.user.id) {
    res.status(403).json({ error: 'You can only change your own events' });
    return null;
  }
  return ev;
}

// PUT /api/events/:id
async function updateEvent(req, res) {
  const ev = await loadEditableEvent(req, res);
  if (!ev) return;
  const b = req.body;
  if (b.capacity < ev.sold) {
    return res.status(409).json({ error: `${ev.sold} tickets are already sold, so capacity cannot be lower than that` });
  }
  await db.query(
    `UPDATE events SET title = $1, category = $2, city = $3, starts_at = $4, hours = $5, price_usd = $6,
            capacity = $7, description = $8, image_url = $9, is_published = $10 WHERE id = $11`,
    [b.title, b.category, b.city, b.startsAt, b.hours, b.priceUsd, b.capacity, b.description || null, b.imageUrl || null, b.isPublished, ev.id]
  );
  const updated = await db.query(`${EVENT_SELECT} WHERE e.id = $1`, [ev.id]);
  res.json({ event: toEvent(updated.rows[0]) });
}

// DELETE /api/events/:id  (blocked when tickets exist: ON DELETE RESTRICT)
async function deleteEvent(req, res) {
  const ev = await loadEditableEvent(req, res);
  if (!ev) return;
  try {
    await db.query('DELETE FROM events WHERE id = $1', [ev.id]);
  } catch (err) {
    if (err.code === '23503') return res.status(409).json({ error: 'This event has ticket bookings. Unpublish it instead.' });
    throw err;
  }
  res.status(204).end();
}

// ---------- tickets ----------

const BOOKING_SELECT = `
  SELECT eb.id, eb.tickets, eb.total_usd, eb.status, eb.created_at,
         e.id AS event_id, e.title, e.city, e.starts_at, e.image_url,
         u.id AS traveller_id, u.full_name, u.email
  FROM event_bookings eb
  JOIN events e ON e.id = eb.event_id
  JOIN users u ON u.id = eb.traveller_id`;

function toBooking(r) {
  return {
    id: r.id, tickets: r.tickets, totalUsd: Number(r.total_usd), status: r.status, createdAt: r.created_at,
    event: { id: r.event_id, title: r.title, city: r.city, startsAt: r.starts_at, imageUrl: r.image_url },
    traveller: { id: r.traveller_id, name: r.full_name, email: r.email },
  };
}

// POST /api/events/:id/bookings  (traveller buys tickets)
// The event row is locked (FOR UPDATE) so two people cannot buy the last seat at the same time.
async function bookTickets(req, res) {
  const { tickets } = req.body;
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `SELECT e.id, e.price_usd, e.capacity, e.starts_at, e.is_published, a.status AS agency_status
       FROM events e JOIN agencies a ON a.id = e.agency_id WHERE e.id = $1 FOR UPDATE OF e`,
      [req.params.id]
    );
    const ev = rows[0];
    let problem = null;
    if (!ev || !ev.is_published || ev.agency_status !== 'approved') problem = [404, 'Event not found'];
    else if (new Date(ev.starts_at) <= new Date()) problem = [409, 'This event has already started'];
    if (!problem) {
      const sold = (await client.query(
        "SELECT COALESCE(SUM(tickets), 0)::int AS n FROM event_bookings WHERE event_id = $1 AND status IN ('pending', 'paid')",
        [ev.id]
      )).rows[0].n;
      const left = ev.capacity - sold;
      if (tickets > left) problem = [409, left > 0 ? `Only ${left} ticket${left === 1 ? '' : 's'} left` : 'This event is sold out'];
    }
    if (problem) {
      await client.query('ROLLBACK');
      return res.status(problem[0]).json({ error: problem[1] });
    }
    const inserted = await client.query(
      'INSERT INTO event_bookings (event_id, traveller_id, tickets, total_usd) VALUES ($1, $2, $3, $4) RETURNING id',
      [ev.id, req.user.id, tickets, Number(ev.price_usd) * tickets]
    );
    await client.query('COMMIT');
    const created = await db.query(`${BOOKING_SELECT} WHERE eb.id = $1`, [inserted.rows[0].id]);
    res.status(201).json({ booking: toBooking(created.rows[0]) });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// GET /api/events/bookings/mine
async function listMyTickets(req, res) {
  const { rows } = await db.query(`${BOOKING_SELECT} WHERE eb.traveller_id = $1 ORDER BY e.starts_at`, [req.user.id]);
  res.json({ bookings: rows.map(toBooking) });
}

// GET /api/events/bookings/agency  (tickets for the agency's events)
async function listAgencyTickets(req, res) {
  const { rows } = await db.query(
    `${BOOKING_SELECT} JOIN agencies a ON a.id = e.agency_id WHERE a.owner_id = $1 ORDER BY e.starts_at`,
    [req.user.id]
  );
  res.json({ bookings: rows.map(toBooking) });
}

// PATCH /api/events/bookings/:bookingId/cancel  (traveller, while unpaid)
async function cancelTickets(req, res) {
  const { rows } = await db.query('SELECT id, traveller_id, status FROM event_bookings WHERE id = $1', [req.params.bookingId]);
  const b = rows[0];
  if (!b) return res.status(404).json({ error: 'Booking not found' });
  if (b.traveller_id !== req.user.id) return res.status(403).json({ error: 'This is not your booking' });
  if (b.status !== 'pending') return res.status(409).json({ error: `A ${b.status} booking cannot be cancelled` });
  await db.query("UPDATE event_bookings SET status = 'cancelled' WHERE id = $1", [b.id]);
  res.json({ message: 'Tickets cancelled' });
}

module.exports = {
  listEvents, listMyEvents, getEvent, createEvent, updateEvent, deleteEvent,
  bookTickets, listMyTickets, listAgencyTickets, cancelTickets,
};
