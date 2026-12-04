const express = require('express');
const { body, query } = require('express-validator');
const validate = require('../middleware/validate');
const requireAuth = require('../middleware/auth');
const payments = require('../controllers/payments.controller');

const router = express.Router();

// The CVC is validated but never stored or logged.
const payRules = [
  body('targetType').isIn(payments.TARGET_TYPES).withMessage('Unknown item type'),
  body('targetId').isInt({ min: 1 }).withMessage('Invalid item id').toInt(),
  body('cardNumber').isString().trim().matches(/^[0-9 ]{12,23}$/).withMessage('Card number must contain only digits'),
  body('expiry').matches(/^(0[1-9]|1[0-2])\/\d{2}$/).withMessage('Expiry must be MM/YY'),
  body('cvc').matches(/^\d{3,4}$/).withMessage('CVC must be 3 or 4 digits'),
  body('cardholder').trim().isLength({ min: 2, max: 100 }).withMessage('Cardholder name is required'),
];

router.post('/', requireAuth, payRules, validate, payments.pay);
router.get('/mine', requireAuth, payments.listMyPayments);
// Provider contact + next steps, only for the traveller who paid
router.get('/contact', requireAuth, [
  query('targetType').isIn(payments.TARGET_TYPES).withMessage('Unknown item type'),
  query('targetId').isInt({ min: 1 }).withMessage('Invalid item id'),
], validate, payments.getContact);

module.exports = router;
