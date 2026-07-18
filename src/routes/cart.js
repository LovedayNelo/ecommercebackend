const { Router } = require('express');
const { body } = require('express-validator');
const { handleValidation } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { getCart, addItem, updateItem, removeItem, clearCart } = require('../controllers/cartController');

const router = Router();

router.use(authenticate);

router.get('/', getCart);

router.post('/', [
  body('product_id').notEmpty().withMessage('Product ID is required'),
  body('quantity').optional().isInt({ min: 1 }).withMessage('Quantity must be a positive integer'),
  handleValidation,
], addItem);

router.put('/:id', [
  body('quantity').isInt({ min: 1 }).withMessage('Quantity must be a positive integer'),
  handleValidation,
], updateItem);

router.delete('/clear', clearCart);
router.delete('/:id', removeItem);

module.exports = router;
