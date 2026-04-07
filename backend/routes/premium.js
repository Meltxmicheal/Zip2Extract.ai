const express = require('express');
const router = express.Router();
const { createOrder, verifyPayment, getPlans } = require('../controllers/premiumController');
const { protect } = require('../middleware/auth');

router.get('/plans', getPlans);
router.post('/create-order', protect, createOrder);
router.post('/verify-payment', protect, verifyPayment);

module.exports = router;
