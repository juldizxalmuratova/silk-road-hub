const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const requireAuth = require('../middleware/auth');
const optionalAuth = require('../middleware/optionalAuth');
const requireRole = require('../middleware/requireRole');
const products = require('../controllers/products.controller');
const orders = require('../controllers/orders.controller');

const CATEGORIES = ['Ceramics', 'Textiles', 'Jewelry', 'Food', 'Other'];
const idRule = param('id').isInt({ min: 1 }).withMessage('Invalid id').toInt();

// ---------- /api/products ----------
const productRouter = express.Router();

const listRules = [
  query('q').optional().trim().isLength({ max: 100 }),
  query('category').optional().isIn(CATEGORIES),
  query('maxPrice').optional().isFloat({ min: 0 }).toFloat(),
  query('inStock').optional().isBoolean().toBoolean(),
  query('sort').optional().isIn(['newest', 'price_asc', 'price_desc']),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 50 }).toInt(),
];

const productRules = [
  body('title').trim().isLength({ min: 3, max: 200 }).withMessage('Title must be 3-200 characters'),
  body('category').isIn(CATEGORIES).withMessage('Unknown category'),
  body('priceUsd').isFloat({ gt: 0, max: 99999 }).withMessage('Price must be greater than 0').toFloat(),
  body('stock').isInt({ min: 0, max: 10000 }).withMessage('Stock must be 0 or more').toInt(),
  body('description').optional({ values: 'null' }).trim().isLength({ max: 2000 }),
  body('imageUrl').optional({ values: 'falsy' }).trim()
    .matches(/^(\/|https:\/\/)/).withMessage('Image must be a site path (/img/...) or an https URL').isLength({ max: 500 }),
  body('isPublished').isBoolean().withMessage('isPublished must be true or false').toBoolean(),
];

productRouter.get('/', listRules, validate, products.listProducts);
productRouter.get('/mine', requireAuth, requireRole('seller'), products.listMyProducts);
productRouter.get('/:id', idRule, validate, optionalAuth, products.getProduct);
productRouter.post('/', requireAuth, requireRole('seller'), productRules, validate, products.createProduct);
productRouter.put('/:id', requireAuth, requireRole('seller', 'admin'), idRule, productRules, validate, products.updateProduct);
productRouter.delete('/:id', requireAuth, requireRole('seller', 'admin'), idRule, validate, products.deleteProduct);

// ---------- /api/orders ----------
const orderRouter = express.Router();

const orderRules = [
  body('items').isArray({ min: 1, max: 20 }).withMessage('The cart is empty'),
  body('items.*.productId').isInt({ min: 1 }).withMessage('Invalid product').toInt(),
  body('items.*.quantity').isInt({ min: 1, max: 20 }).withMessage('Quantity must be 1-20').toInt(),
  body('deliveryMethod').isIn(['pickup', 'hotel']).withMessage('Choose pickup or hotel delivery'),
  body('deliveryNote').optional({ values: 'null' }).trim().isLength({ max: 500 }),
];

orderRouter.post('/', requireAuth, requireRole('traveller'), orderRules, validate, orders.createOrder);
orderRouter.get('/mine', requireAuth, requireRole('traveller'), orders.listMyOrders);
orderRouter.get('/shop', requireAuth, requireRole('seller'), orders.listShopOrders);
orderRouter.patch('/:id/cancel', requireAuth, idRule, validate, orders.cancelOrder);
orderRouter.patch('/:id/status', requireAuth, requireRole('seller', 'admin'), idRule,
  body('status').isIn(['ready', 'completed']).withMessage('Status must be ready or completed'), validate, orders.updateOrderStatus);

module.exports = { productRouter, orderRouter };
