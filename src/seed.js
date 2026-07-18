require('./config/env');
const { v4: uuidv4 } = require('uuid');
const db = require('./config/db');

const products = [
  { name: 'Wireless Headphones', description: 'Premium noise-canceling wireless headphones with 30-hour battery life.', price: 14999, stock: 50 },
  { name: 'Mechanical Keyboard', description: 'RGB mechanical keyboard with Cherry MX Blue switches.', price: 8999, stock: 30 },
  { name: 'USB-C Hub', description: '7-in-1 USB-C hub with HDMI, USB 3.0, SD card reader, and PD charging.', price: 3499, stock: 100 },
  { name: 'Laptop Stand', description: 'Adjustable aluminum laptop stand with ergonomic design.', price: 3999, stock: 45 },
  { name: 'Webcam 4K', description: 'Ultra HD 4K webcam with auto-focus and built-in microphone.', price: 7999, stock: 25 },
  { name: 'Bluetooth Speaker', description: 'Portable waterproof Bluetooth speaker with 360° sound.', price: 5999, stock: 60 },
  { name: 'Smart Watch', description: 'Fitness tracker smart watch with heart rate monitor and GPS.', price: 19999, stock: 20 },
  { name: 'Mouse Pad XL', description: 'Large gaming mouse pad with stitched edges and non-slip base.', price: 1999, stock: 150 },
  { name: 'Monitor Arm', description: 'Gas spring monitor arm for desks up to 2 inches thick.', price: 6999, stock: 35 },
  { name: 'Desk Lamp', description: 'LED desk lamp with adjustable color temperature and brightness.', price: 4499, stock: 40 },
];

const insert = db.prepare('INSERT OR IGNORE INTO products (id, name, description, price, stock) VALUES (?, ?, ?, ?, ?)');

const existingCount = db.prepare('SELECT COUNT(*) as count FROM products').get().count;

if (existingCount > 0) {
  console.log(`Database already has ${existingCount} products. Skipping seed.`);
  process.exit(0);
}

const insertMany = db.transaction((items) => {
  for (const p of items) {
    insert.run(uuidv4(), p.name, p.description, p.price, p.stock);
  }
});

insertMany(products);
console.log(`Seeded ${products.length} products successfully.`);
process.exit(0);
