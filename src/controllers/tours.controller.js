const { matchedData } = require('express-validator');
const db = require('../db/pool');

const SORTS = {               // whitelist: user input never goes into ORDER BY directly
  newest: 't.created_at DESC',
  price_asc: 't.price_usd ASC',
  price_desc: 't.price_usd DESC',
  days: 't.days ASC',
};

// Columns returned for every tour (seasons + rating are calculated, not stored)
const TOUR_SELECT = `
  SELECT t.id, t.title, t.country, t.days, t.price_usd, t.climate, t.family_policy,
         t.description, t.image_url, t.is_published, t.created_at,
         a.id AS agency_id, a.name AS agency_name,
         COALESCE((SELECT array_agg(s.season ORDER BY s.season)
                   FROM tour_seasons s WHERE s.tour_id = t.id), '{}') AS seasons,
         (SELECT ROUND(AVG(r.rating), 1) FROM reviews r
            JOIN bookings b ON b.id = r.booking_id WHERE b.tour_id = t.id) AS avg_rating,
         (SELECT COUNT(*)::int FROM reviews r
            JOIN bookings b ON b.id = r.booking_id WHERE b.tour_id = t.id) AS review_count
  FROM tours t
  JOIN agencies a ON a.id = t.agency_id`;

function toTour(row) {
  return {
    id: row.id,
    title: row.title,
    country: row.country,
    days: row.days,
    priceUsd: Number(row.price_usd),
    climate: row.climate,
    familyPolicy: row.family_policy,
    seasons: row.seasons,
    description: row.description,
    imageUrl: row.image_url,
    isPublished: row.is_published,
    agency: { id: row.agency_id, name: row.agency_name },
    rating: row.avg_rating === null ? null : Number(row.avg_rating),
    reviewCount: row.review_count,
    createdAt: row.created_at,
  };
}

// The logged-in user's agency (or undefined)
async function findMyAgency(userId) {
  const { rows } = await db.query('SELECT id, status FROM agencies WHERE owner_id = $1', [userId]);
  return rows[0];
}

// GET /api/tours  (public: only published tours of approved agencies)
async function listTours(req, res) {
  // Express 5 makes req.query read-only, so the validated + converted values
  // (numbers, booleans) are read with matchedData() instead.
  const filters = matchedData(req, { locations: ['query'] });
  const { q, country, season, climate, family, minPrice, maxPrice, maxDays } = filters;
  const page = filters.page || 1;
  const limit = filters.limit || 12;

  const where = ["t.is_published = true", "a.status = 'approved'"];
  const params = [];
  const add = (sql, value) => { params.push(value); where.push(sql.replaceAll('?', `$${params.length}`)); };

  if (q) add('(t.title ILIKE ? OR t.country ILIKE ?)', `%${q}%`);
  if (country) add('t.country ILIKE ?', country);
  if (season) add('EXISTS (SELECT 1 FROM tour_seasons s WHERE s.tour_id = t.id AND s.season = ?)', season);
  if (climate) add('t.climate = ?', climate);
  if (family) add("(t.family_policy = ? OR t.family_policy = 'both')", family);
  if (minPrice) add('t.price_usd >= ?', minPrice);
  if (maxPrice) add('t.price_usd <= ?', maxPrice);
  if (maxDays) add('t.days <= ?', maxDays);

  const whereSql = `WHERE ${where.join(' AND ')}`;
  const orderSql = SORTS[filters.sort] || SORTS.newest;

  const countResult = await db.query(
    `SELECT COUNT(*)::int AS total FROM tours t JOIN agencies a ON a.id = t.agency_id ${whereSql}`,
    params
  );
  const { rows } = await db.query(
    `${TOUR_SELECT} ${whereSql} ORDER BY ${orderSql}, t.id
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, (page - 1) * limit]
  );

  const total = countResult.rows[0].total;
  res.json({ tours: rows.map(toTour), page, limit, total, totalPages: Math.ceil(total / limit) });
}

// GET /api/tours/mine  (agency: all own tours, including drafts)
async function listMyTours(req, res) {
  const agency = await findMyAgency(req.user.id);
  if (!agency) return res.status(403).json({ error: 'You do not have an agency profile' });
  const { rows } = await db.query(`${TOUR_SELECT} WHERE t.agency_id = $1 ORDER BY t.created_at DESC`, [agency.id]);
  res.json({ agencyStatus: agency.status, tours: rows.map(toTour) });
}

// GET /api/tours/:id  (published tours for everyone; drafts only for the owner or admin)
async function getTour(req, res) {
  const { rows } = await db.query(`${TOUR_SELECT} WHERE t.id = $1`, [req.params.id]);
  const row = rows[0];
  if (!row) return res.status(404).json({ error: 'Tour not found' });

  const isPublic = row.is_published;
  if (!isPublic) {
    const owner = req.user && (await findMyAgency(req.user.id));
    const allowed = req.user && (req.user.role === 'admin' || (owner && owner.id === row.agency_id));
    if (!allowed) return res.status(404).json({ error: 'Tour not found' }); // do not reveal drafts
  }
  res.json({ tour: toTour(row) });
}

// GET /api/tours/:id/reviews
async function listTourReviews(req, res) {
  const { rows } = await db.query(
    `SELECT r.id, r.rating, r.comment, r.created_at, u.full_name
     FROM reviews r
     JOIN bookings b ON b.id = r.booking_id
     JOIN users u ON u.id = b.traveller_id
     WHERE b.tour_id = $1
     ORDER BY r.created_at DESC`,
    [req.params.id]
  );
  res.json({
    reviews: rows.map((r) => ({
      id: r.id, rating: r.rating, comment: r.comment, author: r.full_name, createdAt: r.created_at,
    })),
  });
}

// Writes the tour's seasons inside an open transaction (delete old, insert new)
async function saveSeasons(client, tourId, seasons) {
  await client.query('DELETE FROM tour_seasons WHERE tour_id = $1', [tourId]);
  for (const season of [...new Set(seasons)]) {
    await client.query('INSERT INTO tour_seasons (tour_id, season) VALUES ($1, $2)', [tourId, season]);
  }
}

// POST /api/tours  (approved agencies only)
async function createTour(req, res) {
  const agency = await findMyAgency(req.user.id);
  if (!agency) return res.status(403).json({ error: 'You do not have an agency profile' });
  if (agency.status !== 'approved') {
    return res.status(403).json({ error: 'Your agency is waiting for admin approval' });
  }

  const t = req.body;
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO tours (agency_id, title, country, days, price_usd, climate, family_policy,
                          description, image_url, is_published)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id`,
      [agency.id, t.title, t.country, t.days, t.priceUsd, t.climate, t.familyPolicy,
       t.description || null, t.imageUrl || null, t.isPublished]
    );
    await saveSeasons(client, rows[0].id, t.seasons || []);
    await client.query('COMMIT');

    const created = await db.query(`${TOUR_SELECT} WHERE t.id = $1`, [rows[0].id]);
    res.status(201).json({ tour: toTour(created.rows[0]) });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// Checks that the tour exists and the user may change it (owner agency or admin)
async function loadEditableTour(req, res) {
  const { rows } = await db.query(
    `SELECT t.id, a.owner_id FROM tours t JOIN agencies a ON a.id = t.agency_id WHERE t.id = $1`,
    [req.params.id]
  );
  const tour = rows[0];
  if (!tour) { res.status(404).json({ error: 'Tour not found' }); return null; }
  if (req.user.role !== 'admin' && tour.owner_id !== req.user.id) {
    res.status(403).json({ error: 'You can only change your own tours' });
    return null;
  }
  return tour;
}

// PUT /api/tours/:id
async function updateTour(req, res) {
  const tour = await loadEditableTour(req, res);
  if (!tour) return;

  const t = req.body;
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE tours SET title = $1, country = $2, days = $3, price_usd = $4, climate = $5,
              family_policy = $6, description = $7, image_url = $8, is_published = $9
       WHERE id = $10`,
      [t.title, t.country, t.days, t.priceUsd, t.climate, t.familyPolicy,
       t.description || null, t.imageUrl || null, t.isPublished, tour.id]
    );
    await saveSeasons(client, tour.id, t.seasons || []);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  const updated = await db.query(`${TOUR_SELECT} WHERE t.id = $1`, [tour.id]);
  res.json({ tour: toTour(updated.rows[0]) });
}

// DELETE /api/tours/:id  (blocked with 409 if the tour has bookings: ON DELETE RESTRICT)
async function deleteTour(req, res) {
  const tour = await loadEditableTour(req, res);
  if (!tour) return;
  try {
    await db.query('DELETE FROM tours WHERE id = $1', [tour.id]);
  } catch (err) {
    if (err.code === '23503') {
      return res.status(409).json({ error: 'This tour has bookings. Unpublish it instead of deleting it.' });
    }
    throw err;
  }
  res.status(204).end();
}

module.exports = {
  listTours, listMyTours, getTour, listTourReviews, createTour, updateTour, deleteTour,
};
