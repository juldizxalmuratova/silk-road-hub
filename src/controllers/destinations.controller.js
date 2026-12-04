const db = require('../db/pool');

// GET /api/destinations
// How many public tours and active host stays each country has.
// Two aggregate queries (GROUP BY) are merged with a FULL OUTER JOIN,
// so a country with only stays (or only tours) still appears.
async function listDestinations(req, res) {
  const { rows } = await db.query(
    `SELECT COALESCE(t.country, h.country) AS country,
            COALESCE(t.tours, 0)::int AS tours,
            COALESCE(h.stays, 0)::int AS stays,
            COALESCE(t.min_price, NULL) AS from_price
     FROM (SELECT tr.country, COUNT(*) AS tours, MIN(tr.price_usd) AS min_price
           FROM tours tr JOIN agencies a ON a.id = tr.agency_id
           WHERE tr.is_published = true AND a.status = 'approved'
           GROUP BY tr.country) t
     FULL OUTER JOIN
          (SELECT country, COUNT(*) AS stays
           FROM homestays WHERE is_active = true
           GROUP BY country) h
       ON h.country = t.country
     ORDER BY country`
  );
  res.json({
    destinations: rows.map((r) => ({
      country: r.country,
      tours: r.tours,
      stays: r.stays,
      fromPrice: r.from_price === null ? null : Number(r.from_price),
    })),
  });
}

module.exports = { listDestinations };
