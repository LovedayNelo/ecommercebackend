const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');

function list(req, res) {
  const { page = 1, limit = 20 } = req.query;
  const offset = (Math.max(1, Number(page)) - 1) * Number(limit);
  const products = db.prepare('SELECT * FROM products ORDER BY created_at DESC LIMIT ? OFFSET ?').all(Number(limit), offset);
  const total = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
  res.json({ products, total, page: Number(page), limit: Number(limit) });
}

function getById(req, res) {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
}

function create(req, res) {
  const { name, description, price, stock, image } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO products (id, name, description, price, stock, image) VALUES (?, ?, ?, ?, ?, ?)').run(id, name, description, price, stock || 0, image || null);
  res.status(201).json({ id, name, description, price, stock, image });
}

function update(req, res) {
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Product not found' });

  const { name, description, price, stock, image } = req.body;
  db.prepare(`
    UPDATE products SET name = ?, description = ?, price = ?, stock = ?, image = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    name ?? existing.name,
    description ?? existing.description,
    price ?? existing.price,
    stock ?? existing.stock,
    image !== undefined ? image : existing.image,
    req.params.id
  );

  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  res.json(updated);
}

function remove(req, res) {
  const result = db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Product not found' });
  res.json({ message: 'Product deleted' });
}

module.exports = { list, getById, create, update, remove };
