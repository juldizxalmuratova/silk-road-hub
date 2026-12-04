const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const requireAuth = require('../middleware/auth');
const optionalAuth = require('../middleware/optionalAuth');
const requireRole = require('../middleware/requireRole');
const stays = require('../controllers/stays.controller');

const router = express.Router();

const ROOM_TYPES = ['private_room', 'apartment', 'traditional_house', 'yurt', 'cabin', 'family_guest_room'];

const idRule = param('id').isInt({ min: 1 }).withMessage('Invalid stay id').toInt();
const requestIdRule = param('requestId').isInt({ min: 1 }).withMessage('Invalid request id').toInt();

const listRules = [
  query('q').optional().trim().isLength({ max: 100 }),
  query('country').optional().trim().isLength({ max: 100 }),
  query('city').optional().trim().isLength({ max: 100 }),
  query('roomType').optional().isIn(ROOM_TYPES),
  query('guests').optional().isInt({ min: 1, max: 30 }).toInt(),
  query('maxPrice').optional().isFloat({ min: 0 }).toFloat(),
  query('free').optional().isBoolean().toBoolean(),
  query('sort').optional().isIn(['newest', 'price_asc', 'price_desc']),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 50 }).toInt(),
];

const stayBodyRules = [
  body('title').trim().isLength({ min: 3, max: 150 }).withMessage('Title must be 3-150 characters'),
  body('country').trim().isLength({ min: 2, max: 100 }).withMessage('Country is required'),
  body('city').trim().isLength({ min: 2, max: 100 }).withMessage('City is required'),
  body('roomType').isIn(ROOM_TYPES).withMessage('Unknown room type'),
  body('pricePerNight').isFloat({ min: 0, max: 50 }).withMessage('Price per night must be 0-50 USD').toFloat(),
  body('maxGuests').isInt({ min: 1, max: 30 }).withMessage('Max guests must be 1-30').toInt(),
  body('description').optional({ values: 'null' }).trim().isLength({ max: 2000 }),
  body('imageUrl').optional({ values: 'falsy' }).trim()
    .matches(/^(\/|https:\/\/)/).withMessage('Image must be a site path (/img/...) or an https URL')
    .isLength({ max: 500 }),
  body('isActive').isBoolean().withMessage('isActive must be true or false').toBoolean(),
];

const requestBodyRules = [
  body('arrivalDate').isISO8601({ strict: true }).withMessage('Arrival date must be YYYY-MM-DD')
    .custom((value) => new Date(value) > new Date()).withMessage('Arrival date must be in the future'),
  body('nights').isInt({ min: 1, max: 30 }).withMessage('Nights must be 1-30').toInt(),
  body('guests').isInt({ min: 1, max: 30 }).withMessage('Guests must be 1-30').toInt(),
  body('message').optional({ values: 'null' }).trim().isLength({ max: 1000 }),
];

const requestUpdateRules = [
  body('status').isIn(['accepted', 'declined', 'cancelled']).withMessage('Status must be accepted, declined or cancelled'),
  body('hostReply').optional({ values: 'null' }).trim().isLength({ max: 1000 }),
];

// Public
router.get('/', listRules, validate, stays.listStays);

// Logged-in routes with fixed paths must come before '/:id'
router.get('/mine', requireAuth, requireRole('traveller'), stays.listMyStays);
router.get('/requests/mine', requireAuth, stays.listMyRequests);
router.get('/requests/incoming', requireAuth, stays.listIncomingRequests);
router.patch('/requests/:requestId', requireAuth, requestIdRule, requestUpdateRules, validate, stays.updateRequest);

router.get('/:id', idRule, validate, optionalAuth, stays.getStay);

// Hosting: any traveller can list a place
router.post('/', requireAuth, requireRole('traveller'), stayBodyRules, validate, stays.createStay);
router.put('/:id', requireAuth, requireRole('traveller', 'admin'), idRule, stayBodyRules, validate, stays.updateStay);
router.delete('/:id', requireAuth, requireRole('traveller', 'admin'), idRule, validate, stays.deleteStay);

// Requesting a stay
router.post('/:id/requests', requireAuth, requireRole('traveller'), idRule, requestBodyRules, validate, stays.createRequest);

module.exports = router;
