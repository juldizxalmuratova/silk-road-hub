const express = require('express');
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const requireAuth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const bookings = require('../controllers/bookings.controller');

const router = express.Router();
const idRule = param('id').isInt({ min: 1 }).withMessage('Invalid booking id').toInt();

const createRules = [
  body('tourId').isInt({ min: 1 }).withMessage('tourId is required').toInt(),
  body('travelDate').isISO8601({ strict: true }).withMessage('Travel date must be YYYY-MM-DD')
    .custom((value) => new Date(value) > new Date()).withMessage('Travel date must be in the future'),
  body('guests').isInt({ min: 1, max: 8 }).withMessage('Guests must be 1-8').toInt(),
];

router.post('/', requireAuth, requireRole('traveller'), createRules, validate, bookings.createBooking);
router.get('/mine', requireAuth, requireRole('traveller'), bookings.listMyBookings);
router.get('/agency', requireAuth, requireRole('agency'), bookings.listAgencyBookings);
router.patch('/:id/cancel', requireAuth, idRule, validate, bookings.cancelBooking);
router.patch('/:id/complete', requireAuth, requireRole('agency', 'admin'), idRule, validate, bookings.completeBooking);

module.exports = router;
