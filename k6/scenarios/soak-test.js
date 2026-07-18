import { group } from 'k6';
import {
  healthCheck,
  listProducts,
  registerUser,
  getProducts,
  addToCart,
  getCart,
  createOrder,
  getOrders,
} from '../helpers.js';

const EMAIL_DOMAIN = 'soak-test.example.com';
const PASSWORD = 'testpassword123';

export let options = {
  stages: [
    { duration: '5m', target: 15 },
    { duration: '10m', target: 15 },
    { duration: '5m', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000'],
    http_req_failed: ['rate<0.01'],
    errors: ['rate<0.05'],
  },
};

export default function () {
  const email = `soak_${__VU}_${__ITER}_${Date.now()}@${EMAIL_DOMAIN}`;

  group('Sustained User Flow', () => {
    healthCheck();
    const prodRes = getProducts();

    if (prodRes.status === 200 && prodRes.json('products').length > 0) {
      const pid = prodRes.json('products')[0].id;
      const regRes = registerUser(email, PASSWORD);
      const token = regRes.json('token');

      if (token) {
        addToCart(token, pid, 2);
        getCart(token);
        createOrder(token, `SoakTest Address ${__VU}`);
        getOrders(token);
      }
    }
  });
}
