const express = require('express');
const router = express.Router();
const {
    addOrderItems,
    getMyOrders,
    getOrders,
    updateOrderStatus,
    calcFee,
} = require('../controllers/orderController');
const { protect, admin } = require('../middleware/authMiddleware');

const {
    orderValidationRules,
    validate,
} = require('../middleware/validationMiddleware');

router.route('/orders').post(protect, orderValidationRules(), validate, addOrderItems);
router.route('/orders/my-orders').get(protect, getMyOrders);
router.route('/orders/calc-fee').post(calcFee); // Public or Protect? User asked for Public/Auth. Let's make it public for ease.
router.route('/admin/orders').get(protect, admin, getOrders);
router.route('/admin/orders/:id/status').put(protect, admin, updateOrderStatus);

module.exports = router;
