const { Router } = require('express');
const { body } = require('express-validator');
const { handleValidation } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { create, list, getById } = require('../controllers/orderController');

const router = Router();

router.use(authenticate);

router.post('/', [
  body('shipping_address').trim().notEmpty().withMessage('Shipping address is required'),
  handleValidation,
], create);

router.get('/', list);
router.get('/:id', getById);

module.exports = router;
