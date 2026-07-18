const { Router } = require('express');
const { body } = require('express-validator');
const { handleValidation } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { list, getById, create, update, remove } = require('../controllers/productController');

const router = Router();

router.get('/', list);
router.get('/:id', getById);

router.post('/', authenticate, [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('price').isInt({ min: 1 }).withMessage('Price must be a positive integer (in cents)'),
  handleValidation,
], create);

router.put('/:id', authenticate, [
  body('price').optional().isInt({ min: 1 }).withMessage('Price must be a positive integer (in cents)'),
  handleValidation,
], update);

router.delete('/:id', authenticate, remove);

module.exports = router;
