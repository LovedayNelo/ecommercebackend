process.env.TEST_DATABASE = ':memory:';
process.env.JWT_SECRET = 'test-secret-key';

const { v4: uuidv4 } = require('uuid');
const request = require('supertest');
const db = require('../src/config/db');
const app = require('../src/index');

const products = [
  { name: 'Test Product A', description: 'Desc A', price: 9999, stock: 10 },
  { name: 'Test Product B', description: 'Desc B', price: 4999, stock: 20 },
];

const insert = db.prepare('INSERT INTO products (id, name, description, price, stock) VALUES (?, ?, ?, ?, ?)');
for (const p of products) {
  insert.run(uuidv4(), p.name, p.description, p.price, p.stock);
}

describe('E-Commerce Backend E2E Tests', function () {
  this.timeout(15000);

  let userToken;
  let userId;
  let productId;
  let secondProductId;
  let cartItemId;
  let orderId;

  describe('Auth', function () {
    it('POST /api/auth/register - should register a new user', function () {
      return request(app)
        .post('/api/auth/register')
        .send({ name: 'Test User', email: 'test@example.com', password: 'password123' })
        .expect(201)
        .expect(res => {
          if (!res.body.user || !res.body.token) throw new Error('Missing user or token');
          if (res.body.user.name !== 'Test User') throw new Error('Name mismatch');
          if (res.body.user.email !== 'test@example.com') throw new Error('Email mismatch');
          userToken = res.body.token;
          userId = res.body.user.id;
        });
    });

    it('POST /api/auth/register - should reject duplicate email', function () {
      return request(app)
        .post('/api/auth/register')
        .send({ name: 'Test User', email: 'test@example.com', password: 'password123' })
        .expect(409)
        .expect(res => {
          if (!res.body.error || !res.body.error.includes('registered')) throw new Error('Wrong error msg');
        });
    });

    it('POST /api/auth/register - should reject invalid data', function () {
      return request(app)
        .post('/api/auth/register')
        .send({ name: '', email: 'bad', password: '12' })
        .expect(400)
        .expect(res => {
          if (!res.body.errors || res.body.errors.length < 3) throw new Error('Should have 3 validation errors');
        });
    });

    it('POST /api/auth/login - should login', function () {
      return request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'password123' })
        .expect(200)
        .expect(res => {
          if (!res.body.token) throw new Error('Missing token');
          userToken = res.body.token;
        });
    });

    it('POST /api/auth/login - should reject wrong password', function () {
      return request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'wrongpassword' })
        .expect(401);
    });

    it('GET /api/auth/me - should return user profile', function () {
      return request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200)
        .expect(res => {
          if (res.body.email !== 'test@example.com') throw new Error('Wrong email');
        });
    });

    it('GET /api/auth/me - should reject without token', function () {
      return request(app)
        .get('/api/auth/me')
        .expect(401);
    });
  });

  describe('Products', function () {
    it('GET /api/products - should list products', function () {
      return request(app)
        .get('/api/products')
        .expect(200)
        .expect(res => {
          if (!Array.isArray(res.body.products)) throw new Error('Products not an array');
          if (res.body.products.length < 2) throw new Error('Should have at least 2 products');
          productId = res.body.products[0].id;
          secondProductId = res.body.products[1].id;
        });
    });

    it('GET /api/products/:id - should get single product', function () {
      return request(app)
        .get(`/api/products/${productId}`)
        .expect(200)
        .expect(res => {
          if (res.body.id !== productId) throw new Error('Wrong product');
        });
    });

    it('GET /api/products/:id - should return 404 for missing product', function () {
      return request(app)
        .get('/api/products/00000000-0000-0000-0000-000000000000')
        .expect(404);
    });

    it('GET /api/products - should paginate', function () {
      return request(app)
        .get('/api/products?page=1&limit=1')
        .expect(200)
        .expect(res => {
          if (res.body.products.length > 1) throw new Error('Limit failed');
          if (res.body.total < 2) throw new Error('Total count wrong');
        });
    });
  });

  describe('Cart', function () {
    it('POST /api/cart - should add item to cart', function () {
      return request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ product_id: productId, quantity: 2 })
        .expect(201)
        .expect(res => {
          if (res.body.product_id !== productId) throw new Error('Wrong product');
          if (res.body.quantity !== 2) throw new Error('Wrong quantity');
          cartItemId = res.body.id;
        });
    });

    it('POST /api/cart - should add second item to cart', function () {
      return request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ product_id: secondProductId, quantity: 1 })
        .expect(201);
    });

    it('GET /api/cart - should return cart with items and total', function () {
      return request(app)
        .get('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200)
        .expect(res => {
          if (res.body.items.length !== 2) throw new Error('Should have 2 items');
          if (res.body.total <= 0) throw new Error('Total should be positive');
        });
    });

    it('PUT /api/cart/:id - should update item quantity', function () {
      return request(app)
        .put(`/api/cart/${cartItemId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 3 })
        .expect(200)
        .expect(res => {
          if (res.body.quantity !== 3) throw new Error('Wrong quantity');
        });
    });

    it('POST /api/cart - should reject with insufficient stock', function () {
      return request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ product_id: productId, quantity: 9999 })
        .expect(400);
    });

    it('DELETE /api/cart/:id - should remove item', function () {
      return request(app)
        .delete(`/api/cart/${cartItemId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
    });

    it('GET /api/cart - should reflect removal', function () {
      return request(app)
        .get('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200)
        .expect(res => {
          if (res.body.items.length !== 1) throw new Error('Should have 1 item after removal');
        });
    });

    it('DELETE /api/cart/clear - should clear cart', function () {
      return request(app)
        .delete('/api/cart/clear')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
    });

    it('POST /api/cart - should reject without auth', function () {
      return request(app)
        .post('/api/cart')
        .send({ product_id: productId, quantity: 1 })
        .expect(401);
    });
  });

  describe('Orders', function () {
    before(function () {
      return request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ product_id: productId, quantity: 2 })
        .expect(201);
    });

    it('POST /api/orders - should create order and clear cart', function () {
      return request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ shipping_address: '123 Test St, TestCity, TC 12345' })
        .expect(201)
        .expect(res => {
          if (!res.body.id) throw new Error('Missing order id');
          if (res.body.status !== 'pending') throw new Error('Status should be pending');
          if (res.body.total <= 0) throw new Error('Total should be positive');
          if (!res.body.items || res.body.items.length === 0) throw new Error('Should have items');
          if (!res.body.shipping_address) throw new Error('Missing shipping address');
          orderId = res.body.id;
        });
    });

    it('POST /api/orders - should reject if cart is empty', function () {
      return request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ shipping_address: '123 Test St' })
        .expect(400)
        .expect(res => {
          if (!res.body.error || !res.body.error.toLowerCase().includes('empty')) throw new Error('Should say cart empty');
        });
    });

    it('GET /api/orders - should list orders', function () {
      return request(app)
        .get('/api/orders')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200)
        .expect(res => {
          if (!Array.isArray(res.body.orders)) throw new Error('Orders not array');
          if (res.body.orders.length < 1) throw new Error('Should have at least 1 order');
          if (res.body.total < 1) throw new Error('Total count wrong');
        });
    });

    it('GET /api/orders/:id - should get order details', function () {
      return request(app)
        .get(`/api/orders/${orderId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200)
        .expect(res => {
          if (res.body.id !== orderId) throw new Error('Wrong order');
          if (!res.body.items || res.body.items.length === 0) throw new Error('Missing items');
        });
    });

    it('GET /api/orders/:id - should return 404 for wrong user', function () {
      const jwt = require('jsonwebtoken');
      const fakeToken = jwt.sign({ id: 'fake-id', email: 'fake@test.com' }, process.env.JWT_SECRET);
      return request(app)
        .get(`/api/orders/${orderId}`)
        .set('Authorization', `Bearer ${fakeToken}`)
        .expect(404);
    });

    it('POST /api/orders - should reject without shipping_address', function () {
      return request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${userToken}`)
        .send({})
        .expect(400);
    });
  });

  describe('Payments', function () {
    before(function () {
      return request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ product_id: productId, quantity: 1 })
        .expect(201)
        .then(() => {
          return request(app)
            .post('/api/orders')
            .set('Authorization', `Bearer ${userToken}`)
            .send({ shipping_address: '123 Test St' })
            .expect(201)
            .then(res => { orderId = res.body.id; });
        });
    });

    it('POST /api/payments/create-payment-intent - should fail gracefully without Stripe key', function () {
      return request(app)
        .post('/api/payments/create-payment-intent')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ order_id: orderId })
        .expect(503)
        .expect(res => {
          if (!res.body.error || !res.body.error.includes('not configured')) throw new Error('Wrong error');
        });
    });
  });

  describe('General', function () {
    it('GET /api/health - should return ok', function () {
      return request(app)
        .get('/api/health')
        .expect(200)
        .expect(res => {
          if (res.body.status !== 'ok') throw new Error('Health check failed');
        });
    });

    it('GET /api/products - should work without auth', function () {
      return request(app)
        .get('/api/products')
        .expect(200);
    });
  });
});
