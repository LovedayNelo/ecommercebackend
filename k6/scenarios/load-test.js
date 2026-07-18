import { group } from 'k6';
import {
  healthCheck,
  listProducts,
  registerUser,
  loginUser,
  getProducts,
  addToCart,
  getCart,
  createOrder,
} from '../helpers.js';

const EMAIL_DOMAIN = 'load-test.example.com';
const PASSWORD = 'testpassword123';

export let options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '1m', target: 10 },
    { duration: '30s', target: 20 },
    { duration: '1m', target: 20 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<800'],
    http_req_failed: ['rate<0.01'],
    errors: ['rate<0.05'],
  },
};

export default function () {
  const email = `load_${__VU}_${__ITER}_${Date.now()}@${EMAIL_DOMAIN}`;

  group('Browse Products', () => {
    healthCheck();
    listProducts();
    const prodRes = getProducts();
    const pid = prodRes.status === 200 && prodRes.json('products').length > 0
      ? prodRes.json('products')[0].id
      : null;

    if (pid) {
      const regRes = registerUser(email, PASSWORD);
      const token = regRes.json('token');

      if (token) {
        addToCart(token, pid, 1);
        getCart(token);
        createOrder(token, `LoadTest Address ${__VU}`);
      }
    }
  });
}
