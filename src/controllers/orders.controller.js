const db = require('../db/pool');

// Loads orders with their items. unit_price is the price at the moment of purchase.
async function loadOrders(whereSql, params, onlySellerId = null) {
  const { rows: orders } = await db.query(
    `SELECT o.id, o.total_usd, o.delivery_method, o.delivery_note, o.status, o.created_at,
            u.id AS buyer_id, u.full_name AS buyer_name, u.email AS buyer_email
     FROM orders o JOIN users u ON u.id = o.buyer_id ${whereSql} ORDER BY o.created_at DESC`,
    params
  );
  if (!orders.length) return [];
  const { rows: items } = await db.query(
    `SELECT oi.order_id, oi.product_id, oi.quantity, oi.unit_price, p.title, p.image_url, p.seller_id, s.shop_name
     FROM order_items oi JOIN products p ON p.id = oi.product_id JOIN sellers s ON s.id = p.seller_id
     WHERE oi.order_id = ANY($1::int[])`,
    [orders.map((o) => o.id)]
  );
  return orders.map((o) => ({
    id: o.id, totalUsd: Number(o.total_usd), deliveryMethod: o.delivery_method, deliveryNote: o.delivery_note,
    status: o.status, createdAt: o.created_at,
    buyer: { id: o.buyer_id, name: o.buyer_name, email: o.buyer_email },
    items: items
      .filter((i) => i.order_id === o.id && (onlySellerId === null || i.seller_id === onlySellerId))
      .map((i) => ({
        productId: i.product_id, title: i.title, imageUrl: i.image_url, shopName: i.shop_name,
        quantity: i.quantity, unitPrice: Number(i.unit_price),
      })),
  }));
}

// POST /api/orders  { items: [{ productId, quantity }], deliveryMethod, deliveryNote }
// One transaction: lock the products, check stock, reduce stock, write the order and its items.
async function createOrder(req, res) {
  // Merge duplicate lines ("2 plates" + "1 plate" = "3 plates")
  const wanted = new Map();
  req.body.items.forEach(({ productId, quantity }) => wanted.set(productId, (wanted.get(productId) || 0) + quantity));
  const ids = [...wanted.keys()].sort((a, b) => a - b); // fixed lock order avoids deadlocks

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: products } = await client.query(
      `SELECT p.id, p.title, p.price_usd, p.stock, p.is_published, s.status AS shop_status
       FROM products p JOIN sellers s ON s.id = p.seller_id
       WHERE p.id = ANY($1::int[]) ORDER BY p.id FOR UPDATE OF p`,
      [ids]
    );
    const problems = [];
    ids.forEach((id) => {
      const p = products.find((x) => x.id === id);
      const qty = wanted.get(id);
      if (!p || !p.is_published || p.shop_status !== 'approved') problems.push(`Product ${id} is not available`);
      else if (qty > 20) problems.push(`At most 20 of "${p.title}" per order`);
      else if (p.stock < qty) problems.push(p.stock ? `Only ${p.stock} of "${p.title}" left` : `"${p.title}" is sold out`);
    });
    if (problems.length) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: problems.join('. ') });
    }

    // Prices come from the database, never from the browser
    const total = products.reduce((sum, p) => sum + Number(p.price_usd) * wanted.get(p.id), 0);
    const { rows } = await client.query(
      'INSERT INTO orders (buyer_id, total_usd, delivery_method, delivery_note) VALUES ($1, $2, $3, $4) RETURNING id',
      [req.user.id, total, req.body.deliveryMethod, req.body.deliveryNote || null]
    );
    const orderId = rows[0].id;
    for (const p of products) {
      await client.query(
        'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES ($1, $2, $3, $4)',
        [orderId, p.id, wanted.get(p.id), p.price_usd]
      );
      await client.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [wanted.get(p.id), p.id]);
    }
    await client.query('COMMIT');

    const [order] = await loadOrders('WHERE o.id = $1', [orderId]);
    res.status(201).json({ order });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// GET /api/orders/mine  (buyer)
async function listMyOrders(req, res) {
  res.json({ orders: await loadOrders('WHERE o.buyer_id = $1', [req.user.id]) });
}

// GET /api/orders/shop  (seller: orders that contain the shop's products, showing only its own lines)
async function listShopOrders(req, res) {
  const { rows } = await db.query('SELECT id FROM sellers WHERE owner_id = $1', [req.user.id]);
  if (!rows[0]) return res.status(403).json({ error: 'You do not have a shop profile' });
  const shopId = rows[0].id;
  const orders = await loadOrders(
    `WHERE EXISTS (SELECT 1 FROM order_items oi JOIN products p ON p.id = oi.product_id
                   WHERE oi.order_id = o.id AND p.seller_id = $1)`,
    [shopId],
    shopId
  );
  res.json({ orders });
}

// PATCH /api/orders/:id/cancel  (buyer, while unpaid; the stock goes back on the shelf)
async function cancelOrder(req, res) {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query('SELECT id, buyer_id, status FROM orders WHERE id = $1 FOR UPDATE', [req.params.id]);
    const o = rows[0];
    let problem = null;
    if (!o) problem = [404, 'Order not found'];
    else if (o.buyer_id !== req.user.id) problem = [403, 'This is not your order'];
    else if (o.status !== 'pending') problem = [409, `A ${o.status} order cannot be cancelled`];
    if (problem) { await client.query('ROLLBACK'); return res.status(problem[0]).json({ error: problem[1] }); }

    await client.query(
      `UPDATE products p SET stock = p.stock + oi.quantity
       FROM order_items oi WHERE oi.order_id = $1 AND oi.product_id = p.id`,
      [o.id]
    );
    await client.query("UPDATE orders SET status = 'cancelled' WHERE id = $1", [o.id]);
    await client.query('COMMIT');
    res.json({ message: 'Order cancelled' });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// PATCH /api/orders/:id/status  { status: 'ready' | 'completed' }  (a seller whose products are in the paid order)
async function updateOrderStatus(req, res) {
  const { rows } = await db.query(
    `SELECT o.id, o.status,
            EXISTS (SELECT 1 FROM order_items oi JOIN products p ON p.id = oi.product_id
                    JOIN sellers s ON s.id = p.seller_id WHERE oi.order_id = o.id AND s.owner_id = $2) AS is_seller
     FROM orders o WHERE o.id = $1`,
    [req.params.id, req.user.id]
  );
  const o = rows[0];
  if (!o) return res.status(404).json({ error: 'Order not found' });
  if (!o.is_seller && req.user.role !== 'admin') return res.status(403).json({ error: 'This order has none of your products' });
  const next = req.body.status;
  const allowed = { paid: ['ready'], ready: ['completed'] };
  if (!(allowed[o.status] || []).includes(next)) {
    return res.status(409).json({ error: `An order that is ${o.status} cannot become ${next}` });
  }
  await db.query('UPDATE orders SET status = $1 WHERE id = $2', [next, o.id]);
  res.json({ message: `Order marked as ${next}` });
}

module.exports = { createOrder, listMyOrders, listShopOrders, cancelOrder, updateOrderStatus };
