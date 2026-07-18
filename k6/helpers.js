import http from 'k6/http';
import { check, group } from 'k6';
import { Rate } from 'k6/metrics';

export const errorRate = new Rate('errors');

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export function healthCheck() {
  return group('Health Check', () => {
    const res = http.get(`${BASE_URL}/api/health`);
    const ok = check(res, {
      'health status is 200': r => r.status === 200,
      'health body is ok': r => r.json('status') === 'ok',
    });
    errorRate.add(!ok);
    return res;
  });
}

export function listProducts() {
  return group('List Products', () => {
    const res = http.get(`${BASE_URL}/api/products`);
    const ok = check(res, {
      'products status is 200': r => r.status === 200,
      'products list is array': r => Array.isArray(r.json('products')),
      'products have items': r => r.json('products').length > 0,
    });
    errorRate.add(!ok);
    return res;
  });
}

export function registerUser(email, password) {
  return group('Register User', () => {
    const payload = JSON.stringify({
      name: `TestUser_${email.split('@')[0]}`,
      email: email,
      password: password,
    });
    const params = { headers: { 'Content-Type': 'application/json' } };
    const res = http.post(`${BASE_URL}/api/auth/register`, payload, params);
    const ok = check(res, {
      'register status is 201': r => r.status === 201,
      'register has token': r => r.json('token') !== undefined,
    });
    if (!ok && res.status !== 409) {
      errorRate.add(true);
    }
    return res;
  });
}

export function loginUser(email, password) {
  return group('Login User', () => {
    const payload = JSON.stringify({ email, password });
    const params = { headers: { 'Content-Type': 'application/json' } };
    const res = http.post(`${BASE_URL}/api/auth/login`, payload, params);
    const ok = check(res, {
      'login status is 200': r => r.status === 200,
      'login has token': r => r.json('token') !== undefined,
    });
    errorRate.add(!ok);
    return res;
  });
}

export function getProducts() {
  return group('Get Products', () => {
    const res = http.get(`${BASE_URL}/api/products`);
    const ok = check(res, {
      'get products status is 200': r => r.status === 200,
    });
    errorRate.add(!ok);
    return res;
  });
}

export function getProductById(productId) {
  return group('Get Product By ID', () => {
    const res = http.get(`${BASE_URL}/api/products/${productId}`);
    const ok = check(res, {
      'get product by id status is 200': r => r.status === 200,
    });
    errorRate.add(!ok);
    return res;
  });
}

export function addToCart(token, productId, quantity) {
  return group('Add To Cart', () => {
    const payload = JSON.stringify({ product_id: productId, quantity });
    const params = {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    };
    const res = http.post(`${BASE_URL}/api/cart`, payload, params);
    const ok = check(res, {
      'add to cart status is 200/201': r => r.status === 200 || r.status === 201,
    });
    errorRate.add(!ok);
    return res;
  });
}

export function getCart(token) {
  return group('Get Cart', () => {
    const params = { headers: { 'Authorization': `Bearer ${token}` } };
    const res = http.get(`${BASE_URL}/api/cart`, params);
    const ok = check(res, {
      'get cart status is 200': r => r.status === 200,
      'cart has items array': r => Array.isArray(r.json('items')),
    });
    errorRate.add(!ok);
    return res;
  });
}

export function createOrder(token, address) {
  return group('Create Order', () => {
    const payload = JSON.stringify({ shipping_address: address });
    const params = {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    };
    const res = http.post(`${BASE_URL}/api/orders`, payload, params);
    const ok = check(res, {
      'create order status is 201': r => r.status === 201,
      'order has id': r => r.json('id') !== undefined,
      'order status is pending': r => r.json('status') === 'pending',
    });
    errorRate.add(!ok);
    return res;
  });
}

export function getOrders(token) {
  return group('Get Orders', () => {
    const params = { headers: { 'Authorization': `Bearer ${token}` } };
    const res = http.get(`${BASE_URL}/api/orders`, params);
    const ok = check(res, {
      'list orders status is 200': r => r.status === 200,
      'orders list is array': r => Array.isArray(r.json('orders')),
    });
    errorRate.add(!ok);
    return res;
  });
}

export function getMe(token) {
  return group('Get Current User', () => {
    const params = { headers: { 'Authorization': `Bearer ${token}` } };
    const res = http.get(`${BASE_URL}/api/auth/me`, params);
    const ok = check(res, {
      'get me status is 200': r => r.status === 200,
    });
    errorRate.add(!ok);
    return res;
  });
}
