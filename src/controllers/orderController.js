const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');

function create(req, res) {
  const { shipping_address } = req.body;

  const cartItems = db.prepare(`
    SELECT ci.*, p.price, p.stock, p.name
    FROM cart_items ci
    JOIN products p ON ci.product_id = p.id
    WHERE ci.user_id = ?
  `).all(req.user.id);

  if (cartItems.length === 0) {
    return res.status(400).json({ error: 'Cart is empty' });
  }

  const insufficient = cartItems.find(item => item.quantity > item.stock);
  if (insufficient) {
    return res.status(400).json({ error: `Insufficient stock for ${insufficient.name}` });
  }

  const total = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const orderId = uuidv4();

  const insertOrder = db.prepare('INSERT INTO orders (id, user_id, total, shipping_address) VALUES (?, ?, ?, ?)');
  const insertItem = db.prepare('INSERT INTO order_items (id, order_id, product_id, quantity, price) VALUES (?, ?, ?, ?, ?)');
  const updateStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');
  const clearCartItems = db.prepare('DELETE FROM cart_items WHERE user_id = ?');

  const transaction = db.transaction(() => {
    insertOrder.run(orderId, req.user.id, total, shipping_address);

    for (const item of cartItems) {
      insertItem.run(uuidv4(), orderId, item.product_id, item.quantity, item.price);
      updateStock.run(item.quantity, item.product_id);
    }

    clearCartItems.run(req.user.id);
  });

  transaction();

  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  const items = db.prepare(`
    SELECT oi.*, p.name, p.image
    FROM order_items oi
    JOIN products p ON oi.product_id = p.id
    WHERE oi.order_id = ?
  `).all(orderId);

  res.status(201).json({ ...order, items });
}

function list(req, res) {
  const { page = 1, limit = 20 } = req.query;
  const offset = (Math.max(1, Number(page)) - 1) * Number(limit);

  const orders = db.prepare(`
    SELECT * FROM orders WHERE user_id = ?
    ORDER BY created_at DESC LIMIT ? OFFSET ?
  `).all(req.user.id, Number(limit), offset);

  const total = db.prepare('SELECT COUNT(*) as count FROM orders WHERE user_id = ?').get(req.user.id).count;

  const enriched = orders.map(order => {
    const items = db.prepare(`
      SELECT oi.*, p.name, p.image
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = ?
    `).all(order.id);
    return { ...order, items };
  });

  res.json({ orders: enriched, total, page: Number(page), limit: Number(limit) });
}

function getById(req, res) {
  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  const items = db.prepare(`
    SELECT oi.*, p.name, p.image
    FROM order_items oi
    JOIN products p ON oi.product_id = p.id
    WHERE oi.order_id = ?
  `).all(order.id);

  res.json({ ...order, items });
}

module.exports = { create, list, getById };
