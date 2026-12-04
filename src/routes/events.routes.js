const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const requireAuth = require('../middleware/auth');
const optionalAuth = require('../middleware/optionalAuth');
const requireRole = require('../middleware/requireRole');
const events = require('../controllers/events.controller');

const router = express.Router();
const CATEGORIES = ['Food', 'Craft', 'Culture', 'Festival', 'Adventure'];
const idRule = param('id').isInt({ min: 1 }).withMessage('Invalid event id').toInt();

const listRules = [
  query('q').optional().trim().isLength({ max: 100 }),
  query('category').optional().isIn(CATEGORIES),
  query('city').optional().trim().isLength({ max: 100 }),
  query('sort').optional().isIn(['soonest', 'price_asc', 'price_desc']),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 50 }).toInt(),
];

const eventRules = [
  body('title').trim().isLength({ min: 3, max: 200 }).withMessage('Title must be 3-200 characters'),
  body('category').isIn(CATEGORIES).withMessage('Unknown category'),
  body('city').trim().isLength({ min: 2, max: 100 }).withMessage('City is required'),
  body('startsAt').isISO8601().withMessage('Start date and time are required')
    .custom((v) => new Date(v) > new Date()).withMessage('The event must start in the future'),
  body('hours').isFloat({ gt: 0, max: 72 }).withMessage('Duration must be 0.5-72 hours').toFloat(),
  body('priceUsd').isFloat({ gt: 0, max: 99999 }).withMessage('Price must be greater than 0').toFloat(),
  body('capacity').isInt({ min: 1, max: 1000 }).withMessage('Capacity must be 1-1000').toInt(),
  body('description').optional({ values: 'null' }).trim().isLength({ max: 2000 }),
  body('imageUrl').optional({ values: 'falsy' }).trim()
    .matches(/^(\/|https:\/\/)/).withMessage('Image must be a site path (/img/...) or an https URL').isLength({ max: 500 }),
  body('isPublished').isBoolean().withMessage('isPublished must be true or false').toBoolean(),
];

// Public list
router.get('/', listRules, validate, events.listEvents);

// Fixed paths before '/:id'
router.get('/mine', requireAuth, requireRole('agency'), events.listMyEvents);
router.get('/bookings/mine', requireAuth, requireRole('traveller'), events.listMyTickets);
router.get('/bookings/agency', requireAuth, requireRole('agency'), events.listAgencyTickets);
router.patch('/bookings/:bookingId/cancel', requireAuth,
  param('bookingId').isInt({ min: 1 }).toInt(), validate, events.cancelTickets);

router.get('/:id', idRule, validate, optionalAuth, events.getEvent);
router.post('/', requireAuth, requireRole('agency'), eventRules, validate, events.createEvent);
router.put('/:id', requireAuth, requireRole('agency', 'admin'), idRule, eventRules, validate, events.updateEvent);
router.delete('/:id', requireAuth, requireRole('agency', 'admin'), idRule, validate, events.deleteEvent);
router.post('/:id/bookings', requireAuth, requireRole('traveller'), idRule,
  body('tickets').isInt({ min: 1, max: 8 }).withMessage('1-8 tickets').toInt(), validate, events.bookTickets);

module.exports = router;
