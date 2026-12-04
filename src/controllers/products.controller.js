const { matchedData } = require('express-validator');
const db = require('../db/pool');

const SORTS = { newest: 'p.created_at DESC', price_asc: 'p.price_usd ASC', price_desc: 'p.price_usd DESC' };

const PRODUCT_SELECT = `
  SELECT p.id, p.title, p.category, p.price_usd, p.stock, p.description, p.image_url, p.is_published, p.created_at,
         s.id AS seller_id, s.shop_name, s.city
  FROM products p
  JOIN sellers s ON s.id = p.seller_id`;

function toProduct(r) {
  return {
    id: r.id, title: r.title, category: r.category, priceUsd: Number(r.price_usd), stock: r.stock,
    description: r.description, imageUrl: r.image_url, isPublished: r.is_published,
    seller: { id: r.seller_id, shopName: r.shop_name, city: r.city }, createdAt: r.created_at,
  };
}

async function findMyShop(userId) {
  const { rows } = await db.query('SELECT id, status FROM sellers WHERE owner_id = $1', [userId]);
  return rows[0];
}

// GET /api/products  (public: published products of approved shops)
async function listProducts(req, res) {
  const f = matchedData(req, { locations: ['query'] });
  const page = f.page || 1;
  const limit = f.limit || 12;
  const where = ['p.is_published = true', "s.status = 'approved'"];
  const params = [];
  const add = (sql, value) => { params.push(value); where.push(sql.replaceAll('?', `$${params.length}`)); };
  if (f.q) add('(p.title ILIKE ? OR p.description ILIKE ? OR s.shop_name ILIKE ?)', `%${f.q}%`);
  if (f.category) add('p.category = ?', f.category);
  if (f.maxPrice !== undefined) add('p.price_usd <= ?', f.maxPrice);
  if (f.inStock === true) where.push('p.stock > 0');

  const whereSql = `WHERE ${where.join(' AND ')}`;
  const total = (await db.query(`SELECT COUNT(*)::int AS n FROM products p JOIN sellers s ON s.id = p.seller_id ${whereSql}`, params)).rows[0].n;
  const { rows } = await db.query(
    `${PRODUCT_SELECT} ${whereSql} ORDER BY ${SORTS[f.sort] || SORTS.newest}, p.id
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, (page - 1) * limit]
  );
  res.json({ products: rows.map(toProduct), page, limit, total, totalPages: Math.ceil(total / limit) });
}

// GET /api/products/mine  (seller)
async function listMyProducts(req, res) {
  const shop = await findMyShop(req.user.id);
  if (!shop) return res.status(403).json({ error: 'You do not have a shop profile' });
  const { rows } = await db.query(`${PRODUCT_SELECT} WHERE p.seller_id = $1 ORDER BY p.created_at DESC`, [shop.id]);
  res.json({ shopStatus: shop.status, products: rows.map(toProduct) });
}

// GET /api/products/:id
async function getProduct(req, res) {
  const { rows } = await db.query(`${PRODUCT_SELECT} WHERE p.id = $1`, [req.params.id]);
  const row = rows[0];
  if (!row) return res.status(404).json({ error: 'Product not found' });
  if (!row.is_published) {
    const shop = req.user && (await findMyShop(req.user.id));
    const allowed = req.user && (req.user.role === 'admin' || (shop && shop.id === row.seller_id));
    if (!allowed) return res.status(404).json({ error: 'Product not found' });
  }
  res.json({ product: toProduct(row) });
}

// POST /api/products  (approved sellers)
async function createProduct(req, res) {
  const shop = await findMyShop(req.user.id);
  if (!shop) return res.status(403).json({ error: 'You do not have a shop profile' });
  if (shop.status !== 'approved') return res.status(403).json({ error: 'Your shop is waiting for admin approval' });
  const b = req.body;
  const { rows } = await db.query(
    `INSERT INTO products (seller_id, title, category, price_usd, stock, description, image_url, is_published)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
    [shop.id, b.title, b.category, b.priceUsd, b.stock, b.description || null, b.imageUrl || null, b.isPublished]
  );
  const created = await db.query(`${PRODUCT_SELECT} WHERE p.id = $1`, [rows[0].id]);
  res.status(201).json({ product: toProduct(created.rows[0]) });
}

async function loadEditableProduct(req, res) {
  const { rows } = await db.query(
    'SELECT p.id, s.owner_id FROM products p JOIN sellers s ON s.id = p.seller_id WHERE p.id = $1',
    [req.params.id]
  );
  const p = rows[0];
  if (!p) { res.status(404).json({ error: 'Product not found' }); return null; }
  if (req.user.role !== 'admin' && p.owner_id !== req.user.id) {
    res.status(403).json({ error: 'You can only change your own products' });
    return null;
  }
  return p;
}

// PUT /api/products/:id
async function updateProduct(req, res) {
  const p = await loadEditableProduct(req, res);
  if (!p) return;
  const b = req.body;
  await db.query(
    `UPDATE products SET title = $1, category = $2, price_usd = $3, stock = $4, description = $5,
            image_url = $6, is_published = $7 WHERE id = $8`,
    [b.title, b.category, b.priceUsd, b.stock, b.description || null, b.imageUrl || null, b.isPublished, p.id]
  );
  const updated = await db.query(`${PRODUCT_SELECT} WHERE p.id = $1`, [p.id]);
  res.json({ product: toProduct(updated.rows[0]) });
}

// DELETE /api/products/:id  (blocked when it appears in orders: ON DELETE RESTRICT)
async function deleteProduct(req, res) {
  const p = await loadEditableProduct(req, res);
  if (!p) return;
  try {
    await db.query('DELETE FROM products WHERE id = $1', [p.id]);
  } catch (err) {
    if (err.code === '23503') return res.status(409).json({ error: 'This product is in orders. Unpublish it instead.' });
    throw err;
  }
  res.status(204).end();
}

module.exports = { listProducts, listMyProducts, getProduct, createProduct, updateProduct, deleteProduct };
