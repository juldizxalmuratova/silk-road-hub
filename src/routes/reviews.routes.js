const express = require('express');
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const requireAuth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const reviews = require('../controllers/reviews.controller');

const router = express.Router();
const idRule = param('id').isInt({ min: 1 }).withMessage('Invalid review id').toInt();
const reviewRules = [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be 1-5').toInt(),
  body('comment').optional({ values: 'null' }).trim().isLength({ max: 1000 }).withMessage('Comment is too long'),
];
const bookingIdRule = body('bookingId').isInt({ min: 1 }).withMessage('bookingId is required').toInt();

router.post('/', requireAuth, requireRole('traveller'), bookingIdRule, reviewRules, validate, reviews.createReview);
router.put('/:id', requireAuth, idRule, reviewRules, validate, reviews.updateReview);
router.delete('/:id', requireAuth, idRule, validate, reviews.deleteReview);

module.exports = router;
