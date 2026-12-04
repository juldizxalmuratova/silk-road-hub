const db = require('../db/pool');

function toReview(r) {
  return { id: r.id, bookingId: r.booking_id, rating: r.rating, comment: r.comment, createdAt: r.created_at };
}

// POST /api/reviews  (only the traveller of a finished trip, once per booking)
async function createReview(req, res) {
  const { bookingId, rating, comment } = req.body;
  const { rows } = await db.query(
    'SELECT id, traveller_id, status, travel_date FROM bookings WHERE id = $1',
    [bookingId]
  );
  const b = rows[0];
  if (!b) return res.status(404).json({ error: 'Booking not found' });
  if (b.traveller_id !== req.user.id) return res.status(403).json({ error: 'You can only review your own trips' });

  const today = new Date().toISOString().slice(0, 10);
  const tripDone = b.status === 'completed' || (b.status === 'paid' && b.travel_date <= today);
  if (!tripDone) return res.status(409).json({ error: 'You can review a tour after the trip' });

  try {
    const inserted = await db.query(
      `INSERT INTO reviews (booking_id, rating, comment) VALUES ($1, $2, $3)
       RETURNING id, booking_id, rating, comment, created_at`,
      [b.id, rating, comment || null]
    );
    res.status(201).json({ review: toReview(inserted.rows[0]) });
  } catch (err) {
    // reviews.booking_id is UNIQUE: the database itself blocks a second review
    if (err.code === '23505') return res.status(409).json({ error: 'You have already reviewed this trip' });
    throw err;
  }
}

// Loads a review and checks the user may change it
async function loadOwnReview(req, res, allowAdmin) {
  const { rows } = await db.query(
    'SELECT r.id, b.traveller_id FROM reviews r JOIN bookings b ON b.id = r.booking_id WHERE r.id = $1',
    [req.params.id]
  );
  const r = rows[0];
  if (!r) { res.status(404).json({ error: 'Review not found' }); return null; }
  const isAdmin = allowAdmin && req.user.role === 'admin';
  if (!isAdmin && r.traveller_id !== req.user.id) {
    res.status(403).json({ error: 'You can only change your own reviews' });
    return null;
  }
  return r;
}

// PUT /api/reviews/:id  (author only)
async function updateReview(req, res) {
  const r = await loadOwnReview(req, res, false);
  if (!r) return;
  const { rows } = await db.query(
    'UPDATE reviews SET rating = $1, comment = $2 WHERE id = $3 RETURNING id, booking_id, rating, comment, created_at',
    [req.body.rating, req.body.comment || null, r.id]
  );
  res.json({ review: toReview(rows[0]) });
}

// DELETE /api/reviews/:id  (author, or admin to remove abuse)
async function deleteReview(req, res) {
  const r = await loadOwnReview(req, res, true);
  if (!r) return;
  await db.query('DELETE FROM reviews WHERE id = $1', [r.id]);
  res.status(204).end();
}

module.exports = { createReview, updateReview, deleteReview };
