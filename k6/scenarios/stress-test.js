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

const EMAIL_DOMAIN = 'stress-test.example.com';
const PASSWORD = 'testpassword123';

export let options = {
  stages: [
    { duration: '1m', target: 10 },
    { duration: '1m', target: 25 },
    { duration: '1m', target: 50 },
    { duration: '2m', target: 50 },
    { duration: '1m', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<1500'],
    http_req_failed: ['rate<0.02'],
    errors: ['rate<0.10'],
  },
};

export default function () {
  const email = `stress_${__VU}_${__ITER}_${Date.now()}@${EMAIL_DOMAIN}`;

  group('User Flow Under Stress', () => {
    healthCheck();
    listProducts();
    const prodRes = getProducts();

    if (prodRes.status === 200 && prodRes.json('products').length > 0) {
      const pid = prodRes.json('products')[0].id;
      const regRes = registerUser(email, PASSWORD);
      const token = regRes.json('token');

      if (token) {
        for (let i = 0; i < 3; i++) {
          addToCart(token, pid, 1);
        }
        getCart(token);
        createOrder(token, `StressTest Address ${__VU}`);
      }
    }
  });
}
