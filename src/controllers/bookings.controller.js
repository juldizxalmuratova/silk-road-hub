const db = require('../db/pool');

const BOOKING_SELECT = `
  SELECT b.id, b.travel_date, b.guests, b.total_usd, b.status, b.created_at,
         t.id AS tour_id, t.title AS tour_title, t.country, t.days, t.image_url,
         a.name AS agency_name,
         u.id AS traveller_id, u.full_name AS traveller_name, u.email AS traveller_email,
         r.id AS review_id, r.rating AS review_rating
  FROM bookings b
  JOIN tours t    ON t.id = b.tour_id
  JOIN agencies a ON a.id = t.agency_id
  JOIN users u    ON u.id = b.traveller_id
  LEFT JOIN reviews r ON r.booking_id = b.id`;

function toBooking(row) {
  return {
    id: row.id,
    travelDate: row.travel_date,
    guests: row.guests,
    totalUsd: Number(row.total_usd),
    status: row.status,
    tour: {
      id: row.tour_id, title: row.tour_title, country: row.country, days: row.days,
      imageUrl: row.image_url, agencyName: row.agency_name,
    },
    traveller: { id: row.traveller_id, name: row.traveller_name, email: row.traveller_email },
    review: row.review_id ? { id: row.review_id, rating: row.review_rating } : null,
    createdAt: row.created_at,
  };
}

// POST /api/bookings  (traveller books a published tour)
async function createBooking(req, res) {
  const { tourId, travelDate, guests } = req.body;
  const { rows } = await db.query(
    `SELECT t.id, t.price_usd FROM tours t JOIN agencies a ON a.id = t.agency_id
     WHERE t.id = $1 AND t.is_published = true AND a.status = 'approved'`,
    [tourId]
  );
  const tour = rows[0];
  if (!tour) return res.status(404).json({ error: 'Tour not found' });

  // The price is always calculated on the server, never taken from the browser.
  const total = Number(tour.price_usd) * guests;
  const inserted = await db.query(
    `INSERT INTO bookings (traveller_id, tour_id, travel_date, guests, total_usd)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [req.user.id, tour.id, travelDate, guests, total]
  );
  const created = await db.query(`${BOOKING_SELECT} WHERE b.id = $1`, [inserted.rows[0].id]);
  res.status(201).json({ booking: toBooking(created.rows[0]) });
}

// GET /api/bookings/mine
async function listMyBookings(req, res) {
  const { rows } = await db.query(
    `${BOOKING_SELECT} WHERE b.traveller_id = $1 ORDER BY b.created_at DESC`,
    [req.user.id]
  );
  res.json({ bookings: rows.map(toBooking) });
}

// GET /api/bookings/agency  (bookings for the logged-in agency's tours)
async function listAgencyBookings(req, res) {
  const { rows } = await db.query(
    `${BOOKING_SELECT} WHERE a.owner_id = $1 ORDER BY b.travel_date ASC`,
    [req.user.id]
  );
  res.json({ bookings: rows.map(toBooking) });
}

// PATCH /api/bookings/:id/cancel  (traveller, only while unpaid)
async function cancelBooking(req, res) {
  const { rows } = await db.query('SELECT id, traveller_id, status FROM bookings WHERE id = $1', [req.params.id]);
  const b = rows[0];
  if (!b) return res.status(404).json({ error: 'Booking not found' });
  if (b.traveller_id !== req.user.id) return res.status(403).json({ error: 'This is not your booking' });
  if (b.status !== 'pending') return res.status(409).json({ error: `A ${b.status} booking cannot be cancelled` });
  await db.query("UPDATE bookings SET status = 'cancelled' WHERE id = $1", [b.id]);
  res.json({ message: 'Booking cancelled' });
}

// PATCH /api/bookings/:id/complete  (agency marks a paid trip as finished, which allows a review)
async function completeBooking(req, res) {
  const { rows } = await db.query(
    `SELECT b.id, b.status, a.owner_id FROM bookings b
     JOIN tours t ON t.id = b.tour_id JOIN agencies a ON a.id = t.agency_id WHERE b.id = $1`,
    [req.params.id]
  );
  const b = rows[0];
  if (!b) return res.status(404).json({ error: 'Booking not found' });
  if (req.user.role !== 'admin' && b.owner_id !== req.user.id) {
    return res.status(403).json({ error: 'This booking is not for your tour' });
  }
  if (b.status !== 'paid') return res.status(409).json({ error: 'Only paid bookings can be completed' });
  await db.query("UPDATE bookings SET status = 'completed' WHERE id = $1", [b.id]);
  res.json({ message: 'Booking marked as completed' });
}

module.exports = { createBooking, listMyBookings, listAgencyBookings, cancelBooking, completeBooking };
