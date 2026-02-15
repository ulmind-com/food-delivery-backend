const express = require('express');
const router = express.Router();
const {
    addOrderItems,
    getMyOrders,
    getOrders,
    updateOrderStatus,
} = require('../controllers/orderController');
const { protect, admin } = require('../middleware/authMiddleware');

const {
    orderValidationRules,
    validate,
} = require('../middleware/validationMiddleware');

router.route('/orders').post(protect, orderValidationRules(), validate, addOrderItems);
router.route('/orders/my-orders').get(protect, getMyOrders);
router.route('/admin/orders').get(protect, admin, getOrders);
router.route('/admin/orders/:id/status').put(protect, admin, updateOrderStatus);

module.exports = router;
