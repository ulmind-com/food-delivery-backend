const Order = require('../models/Order');

const { calculateDeliveryFee } = require('../utils/distanceService');

// @desc    Calculate delivery fee
// @route   POST /api/orders/calc-fee
// @access  Public
const calcFee = (req, res, next) => {
    try {
        const { lat, lng } = req.body;
        const result = calculateDeliveryFee(lat, lng);
        res.json(result);
    } catch (error) {
        if (error.message.includes('too far')) {
            res.status(400);
        }
        next(error);
    }
};

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
const addOrderItems = async (req, res, next) => {
    try {
        const {
            items,
            totalAmount,
            discountApplied,
            finalAmount,
            deliveryAddress,
            paymentMethod,
        } = req.body;

        if (items && items.length === 0) {
            res.status(400);
            throw new Error('No order items');
        } else {
            const order = new Order({
                customer: req.user._id,
                items,
                totalAmount,
                discountApplied,
                finalAmount,
                deliveryAddress,
                paymentMethod,
            });

            const createdOrder = await order.save();

            // Send Order Confirmation Email
            const { sendOrderStatusEmail } = require('../utils/email.service');
            const User = require('../models/User');
            const user = await User.findById(req.user._id);
            if (user) {
                // Reuse status email with PLACED status
                sendOrderStatusEmail(createdOrder, user).catch(err => console.error(err));
            }

            res.status(201).json(createdOrder);
        }
    } catch (error) {
        next(error);
    }
};

// @desc    Get logged in user orders
// @route   GET /api/orders/my-orders
// @access  Private
const getMyOrders = async (req, res, next) => {
    try {
        const orders = await Order.find({ customer: req.user._id });
        res.json(orders);
    } catch (error) {
        next(error);
    }
};

// @desc    Get all orders
// @route   GET /api/admin/orders
// @access  Private/Admin
const getOrders = async (req, res, next) => {
    try {
        const orders = await Order.find({})
            .populate('customer', 'id name')
            .populate('items.product', 'name');
        res.json(orders);
    } catch (error) {
        next(error);
    }
};

// @desc    Update order status
// @route   PUT /api/admin/orders/:id/status
// @access  Private/Admin
const updateOrderStatus = async (req, res, next) => {
    try {
        const order = await Order.findById(req.params.id);

        if (order) {
            const newStatus = req.body.status;

            // Prevent cancelling if already delivered
            if (newStatus === 'CANCELLED' && order.orderStatus === 'DELIVERED') {
                res.status(400);
                throw new Error('Cannot cancel a delivered order');
            }

            // Logic: If status changes to 'OUT_FOR_DELIVERY', ensure previous was 'PREPARING'
            if (newStatus === 'OUT_FOR_DELIVERY' && order.orderStatus !== 'PREPARING') {
                res.status(400);
                throw new Error('Order must be in PREPARING state before moving to OUT_FOR_DELIVERY');
            }

            // General check: cannot update delivered order
            if (order.orderStatus === 'DELIVERED' && newStatus !== 'DELIVERED') {
                res.status(400);
                throw new Error('Order is already delivered');
            }

            if (newStatus === 'DELIVERED') {
                order.paymentStatus = 'PAID'; // Assuming COD becomes PAID on delivery
            }

            order.orderStatus = newStatus;
            const updatedOrder = await order.save();

            // Emit event to room
            const io = req.app.get('io');
            if (io) {
                io.to(`order_${order._id}`).emit('orderStatusUpdated', {
                    status: newStatus,
                    orderId: order._id,
                });
            }

            // Send Email Notification
            const User = require('../models/User'); // Ensure User model is available
            // Order customer field is ObjectId, so we need to populate or fetch.
            // But we can populate in the findById query above.
            // Let's refetch or populate.
            const populatedOrder = await Order.findById(order._id).populate('customer').populate('items.product');

            if (populatedOrder && populatedOrder.customer) {
                const { sendOrderStatusEmail, sendOrderDeliveredWithInvoice } = require('../utils/email.service');

                if (newStatus === 'DELIVERED') {
                    sendOrderDeliveredWithInvoice(populatedOrder, populatedOrder.customer).catch(err => console.error(err));
                } else if (['ACCEPTED', 'OUT_FOR_DELIVERY'].includes(newStatus)) {
                    sendOrderStatusEmail(populatedOrder, populatedOrder.customer).catch(err => console.error(err));
                }
            }

            res.json(updatedOrder);
        } else {
            res.status(404);
            throw new Error('Order not found');
        }
    } catch (error) {
        next(error);
    }
};

module.exports = {
    addOrderItems,
    getMyOrders,
    getOrders,
    updateOrderStatus,
    calcFee,
};
