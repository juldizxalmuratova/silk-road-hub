const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const requireAuth = require('../middleware/auth');
const optionalAuth = require('../middleware/optionalAuth');
const requireRole = require('../middleware/requireRole');
const tours = require('../controllers/tours.controller');

const router = express.Router();

const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
const CLIMATES = ['warm', 'moderate', 'cold'];
const FAMILY = ['both', 'family', 'adults'];

const idRule = param('id').isInt({ min: 1 }).withMessage('Invalid tour id').toInt();

const listRules = [
  query('q').optional().trim().isLength({ max: 100 }),
  query('country').optional().trim().isLength({ max: 100 }),
  query('season').optional().isIn(SEASONS),
  query('climate').optional().isIn(CLIMATES),
  query('family').optional().isIn(['family', 'adults']),
  query('minPrice').optional().isFloat({ min: 0 }).toFloat(),
  query('maxPrice').optional().isFloat({ min: 0 }).toFloat(),
  query('maxDays').optional().isInt({ min: 1, max: 90 }).toInt(),
  query('sort').optional().isIn(['newest', 'price_asc', 'price_desc', 'days']),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 50 }).toInt(),
];

const tourBodyRules = [
  body('title').trim().isLength({ min: 3, max: 200 }).withMessage('Title must be 3-200 characters'),
  body('country').trim().isLength({ min: 2, max: 100 }).withMessage('Country is required'),
  body('days').isInt({ min: 1, max: 90 }).withMessage('Days must be 1-90').toInt(),
  body('priceUsd').isFloat({ gt: 0, max: 99999999 }).withMessage('Price must be greater than 0').toFloat(),
  body('climate').isIn(CLIMATES).withMessage('Climate must be warm, moderate or cold'),
  body('familyPolicy').isIn(FAMILY).withMessage('Family policy must be both, family or adults'),
  body('seasons').optional().isArray({ max: 4 }).withMessage('Seasons must be a list'),
  body('seasons.*').isIn(SEASONS).withMessage('Unknown season'),
  body('description').optional({ values: 'null' }).trim().isLength({ max: 2000 }),
  body('imageUrl').optional({ values: 'falsy' }).trim()
    .matches(/^(\/|https:\/\/)/).withMessage('Image must be a site path (/img/...) or an https URL')
    .isLength({ max: 500 }),
  body('isPublished').isBoolean().withMessage('isPublished must be true or false').toBoolean(),
];

// Public
router.get('/', listRules, validate, tours.listTours);
// Agency (must come before '/:id', otherwise "mine" would be treated as an id)
router.get('/mine', requireAuth, requireRole('agency'), tours.listMyTours);
router.get('/:id', idRule, validate, optionalAuth, tours.getTour);
router.get('/:id/reviews', idRule, validate, tours.listTourReviews);

// Agency or admin
router.post('/', requireAuth, requireRole('agency'), tourBodyRules, validate, tours.createTour);
router.put('/:id', requireAuth, requireRole('agency', 'admin'), idRule, tourBodyRules, validate, tours.updateTour);
router.delete('/:id', requireAuth, requireRole('agency', 'admin'), idRule, validate, tours.deleteTour);

module.exports = router;
