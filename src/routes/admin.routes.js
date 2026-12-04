const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const requireAuth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const admin = require('../controllers/admin.controller');

const router = express.Router();

// Every admin route: must be logged in (401) AND have the admin role (403)
router.use(requireAuth, requireRole('admin'));

const idRule = param('id').isInt({ min: 1 }).withMessage('Invalid id').toInt();
const statusRule = body('status').isIn(['approved', 'rejected', 'pending'])
  .withMessage('Status must be approved, rejected or pending');
const typeRule = param('type').isIn(admin.CONTENT_TYPES).withMessage('Unknown content type');

router.get('/stats', admin.getStats);

router.get('/partners', [
  query('type').optional().isIn(['agency', 'seller']),
  query('status').optional().isIn(['pending', 'approved', 'rejected']),
], validate, admin.listPartners);
router.patch('/agencies/:id', idRule, statusRule, validate, admin.setAgencyStatus);
router.patch('/sellers/:id', idRule, statusRule, validate, admin.setSellerStatus);

router.get('/users', [
  query('q').optional().trim().isLength({ max: 100 }),
  query('role').optional().isIn(['traveller', 'agency', 'seller', 'admin', 'host']),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 50 }).toInt(),
], validate, admin.listUsers);
router.delete('/users/:id', idRule, validate, admin.deleteUser);

router.get('/content/:type', typeRule, query('q').optional().trim().isLength({ max: 100 }), validate, admin.listContent);
router.patch('/content/:type/:id', typeRule, idRule,
  body('visible').isBoolean().withMessage('visible must be true or false').toBoolean(), validate, admin.setContentVisibility);

router.get('/reviews', query('sort').optional().isIn(['newest', 'lowest']), validate, admin.listReviews);
router.delete('/reviews/:id', idRule, validate, admin.deleteReview);

router.get('/payments', admin.listPayments);

module.exports = router;
