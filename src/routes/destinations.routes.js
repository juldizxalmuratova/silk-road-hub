const express = require('express');
const destinations = require('../controllers/destinations.controller');

const router = express.Router();

router.get('/', destinations.listDestinations);

module.exports = router;
