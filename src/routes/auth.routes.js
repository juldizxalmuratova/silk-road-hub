const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const optionalAuth = require('../middleware/optionalAuth');
const { authLimiter } = require('../middleware/rateLimit');
const auth = require('../controllers/auth.controller');

const router = express.Router();

const registerRules = [
  body('fullName').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
  body('email').trim().isEmail().withMessage('Enter a valid email').toLowerCase(),
  body('password')
    .isLength({ min: 8, max: 72 }).withMessage('Password must be 8-72 characters')
    .matches(/[A-Za-z]/).withMessage('Password must contain a letter')
    .matches(/[0-9]/).withMessage('Password must contain a number'),
  body('role').isIn(['traveller', 'agency', 'seller']).withMessage('Choose traveller, agency or seller'),
  body('businessName')
    .if(body('role').isIn(['agency', 'seller']))
    .trim().isLength({ min: 2, max: 150 }).withMessage('Business name is required for agencies and sellers'),
  body('phone').optional({ values: 'falsy' }).trim().isLength({ max: 30 }),
  body('city').optional({ values: 'falsy' }).trim().isLength({ max: 100 }),
];

const loginRules = [
  body('email').trim().isEmail().withMessage('Enter a valid email').toLowerCase(),
  body('password').isString().notEmpty().withMessage('Password is required'),
];

router.post('/register', authLimiter, registerRules, validate, auth.register);
router.post('/login', authLimiter, loginRules, validate, auth.login);
router.post('/logout', auth.logout);
// Guests get 200 { user: null } instead of 401, so public pages do not log errors
router.get('/me', optionalAuth, auth.me);

module.exports = router;
