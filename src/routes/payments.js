const { Router } = require('express');
const { body } = require('express-validator');
const { handleValidation } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { createPaymentIntent } = require('../controllers/paymentController');

const router = Router();

router.post('/create-payment-intent', authenticate, [
  body('order_id').notEmpty().withMessage('Order ID is required'),
  handleValidation,
], createPaymentIntent);

module.exports = router;
