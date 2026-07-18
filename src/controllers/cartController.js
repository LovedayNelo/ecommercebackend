const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');

function getCart(req, res) {
  const items = db.prepare(`
    SELECT ci.id, ci.quantity, p.id as product_id, p.name, p.description, p.price, p.image, p.stock
    FROM cart_items ci
    JOIN products p ON ci.product_id = p.id
    WHERE ci.user_id = ?
    ORDER BY ci.created_at DESC
  `).all(req.user.id);

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  res.json({ items, total });
}

function addItem(req, res) {
  const { product_id, quantity = 1 } = req.body;

  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(product_id);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  if (product.stock < quantity) {
    return res.status(400).json({ error: 'Insufficient stock' });
  }

  const existing = db.prepare('SELECT * FROM cart_items WHERE user_id = ? AND product_id = ?').get(req.user.id, product_id);

  if (existing) {
    const newQty = existing.quantity + quantity;
    if (newQty > product.stock) {
      return res.status(400).json({ error: 'Insufficient stock' });
    }
    db.prepare('UPDATE cart_items SET quantity = ?, updated_at = datetime(\'now\') WHERE id = ?').run(newQty, existing.id);
    return res.json({ id: existing.id, product_id, quantity: newQty });
  }

  const id = uuidv4();
  db.prepare('INSERT INTO cart_items (id, user_id, product_id, quantity) VALUES (?, ?, ?, ?)').run(id, req.user.id, product_id, quantity);
  res.status(201).json({ id, product_id, quantity });
}

function updateItem(req, res) {
  const item = db.prepare('SELECT * FROM cart_items WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!item) return res.status(404).json({ error: 'Cart item not found' });

  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(item.product_id);
  if (req.body.quantity > product.stock) {
    return res.status(400).json({ error: 'Insufficient stock' });
  }

  db.prepare('UPDATE cart_items SET quantity = ?, updated_at = datetime(\'now\') WHERE id = ?').run(req.body.quantity, req.params.id);
  res.json({ id: item.id, product_id: item.product_id, quantity: req.body.quantity });
}

function removeItem(req, res) {
  const result = db.prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Cart item not found' });
  res.json({ message: 'Item removed from cart' });
}

function clearCart(req, res) {
  db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);
  res.json({ message: 'Cart cleared' });
}

module.exports = { getCart, addItem, updateItem, removeItem, clearCart };
