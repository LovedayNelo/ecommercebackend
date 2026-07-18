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
  getOrders,
  getMe,
} from '../helpers.js';

const EMAIL_DOMAIN = 'perf-test.example.com';
const PASSWORD = 'testpassword123';

export let options = {
  vus: 1,
  duration: '10s',
  thresholds: {
    http_req_duration: ['p(95)<500'],
    errors: ['rate<0.01'],
  },
};

export default function () {
  const vuId = __VU;
  const iterId = __ITER;
  const ts = Date.now();
  const email = `vu${vuId}_iter${iterId}_${ts}@${EMAIL_DOMAIN}`;

  group('Full User Flow', () => {
    healthCheck();
    listProducts();

    const prodRes = getProducts();
    const productIds = prodRes.status === 200 && prodRes.json('products').length > 0
      ? prodRes.json('products').map(p => p.id)
      : [];
    const myProduct = productIds[vuId % productIds.length];
    const myProduct2 = productIds[(vuId + 1) % productIds.length];

    const regRes = registerUser(email, PASSWORD);
    const token = regRes.json('token');

    if (token && myProduct) {
      addToCart(token, myProduct, 1);
      addToCart(token, myProduct2, 2);
      getCart(token);
      createOrder(token, `${vuId} Test Street, City ${iterId}`);
      getOrders(token);
      getMe(token);
    }
  });
}
