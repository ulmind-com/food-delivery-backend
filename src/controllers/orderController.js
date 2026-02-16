const mongoose = require('mongoose');
const Order = require('../models/Order');
const Restaurant = require('../models/Restaurant'); // Import Restaurant model

const { calculateDeliveryFee } = require('../utils/distanceService');

// Helper to resolve ID
const resolveId = (id) => {
    return mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { customId: id };
};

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
const Cart = require('../models/Cart');
const Coupon = require('../models/Coupon');

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
const addOrderItems = async (req, res, next) => {
    try {
        // Check if restaurant is open
        const restaurant = await Restaurant.findOne();
        if (restaurant && !restaurant.isOpen) {
            res.status(400);
            throw new Error('Restaurant is currently closed. Please try again later.');
        }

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
        }

        // ---------------------------------------------------------
        // COUPON LOGIC: Check Cart for applied coupon
        // ---------------------------------------------------------
        const cart = await Cart.findOne({ user: req.user._id });
        let appliedCouponCode = null;

        if (cart && cart.appliedCoupon) {
            appliedCouponCode = cart.appliedCoupon;

            // 1. Verify Coupon Validity Again (Double check logic)
            const coupon = await Coupon.findOne({ code: appliedCouponCode, isActive: true });
            if (!coupon) {
                res.status(400);
                throw new Error(`Coupon ${appliedCouponCode} is invalid or inactive`);
            }

            // 2. Atomic Increment & Limit Check
            // We verify usageLimit constraint here. 
            // If usageLimit is null (unlimited), we just increment.
            // If has limit, we check count < limit.

            let updatedCoupon;
            if (coupon.usageLimit !== null) {
                updatedCoupon = await Coupon.findOneAndUpdate(
                    { _id: coupon._id, usageCount: { $lt: coupon.usageLimit } },
                    { $inc: { usageCount: 1 } },
                    { new: true }
                );

                if (!updatedCoupon) {
                    res.status(400);
                    // Remove invalid coupon from cart so user can retry?
                    cart.appliedCoupon = null;
                    await cart.save();
                    throw new Error(`Coupon ${appliedCouponCode} has reached its usage limit!`);
                }
            } else {
                // Unlimited usage, just increment
                await Coupon.findByIdAndUpdate(coupon._id, { $inc: { usageCount: 1 } });
            }
        }

        // ---------------------------------------------------------
        // CREATE ORDER
        // ---------------------------------------------------------
        const order = new Order({
            customer: req.user._id,
            items,
            totalAmount,
            discountApplied: appliedCouponCode ? discountApplied : 0, // Ensure strictly linked
            finalAmount,
            deliveryAddress,
            paymentMethod,
        });

        const createdOrder = await order.save();

        // ---------------------------------------------------------
        // POST-ORDER: Clear Cart
        // ---------------------------------------------------------
        if (cart) {
            cart.items = [];
            cart.appliedCoupon = null;
            await cart.save();
        }

        // Send Order Confirmation Email
        const { sendOrderStatusEmail } = require('../utils/email.service');
        const User = require('../models/User');
        const user = await User.findById(req.user._id);
        if (user) {
            // Reuse status email with PLACED status
            sendOrderStatusEmail(createdOrder, user).catch(err => console.error(err));
        }

        res.status(201).json(createdOrder);
    } catch (error) {
        next(error);
    }
};

// @desc    Get logged in user orders
// @route   GET /api/orders/my-orders
// @access  Private
const getMyOrders = async (req, res, next) => {
    try {
        const orders = await Order.find({ customer: req.user._id }).sort({ createdAt: -1 });
        res.json(orders);
    } catch (error) {
        next(error);
    }
};

// @desc    Get order by ID (ObjectId or CustomID)
// @route   GET /api/orders/:id
// @access  Private
const getOrderById = async (req, res, next) => {
    try {
        const order = await Order.findOne(resolveId(req.params.id))
            .populate('customer', 'name email customId')
            .populate('items.product', 'name customId imageURL');

        if (order) {
            // Check if admin or owner
            if (req.user.role === 'Admin' || order.customer._id.equals(req.user._id)) {
                res.json(order);
            } else {
                res.status(401);
                throw new Error('Not authorized to view this order');
            }
        } else {
            res.status(404);
            throw new Error('Order not found');
        }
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
            .sort({ createdAt: -1 })
            .populate('customer', 'id name customId')
            .populate('items.product', 'name customId');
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
        const order = await Order.findOne(resolveId(req.params.id));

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
                // We typically use mongo ID for rooms as it's immutable and standard
                io.to(`order_${order._id}`).emit('orderStatusUpdated', {
                    status: newStatus,
                    orderId: order._id,
                    customId: order.customId,
                });
            }

            // Send Email Notification
            const User = require('../models/User');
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
    getOrderById,
    getOrders,
    updateOrderStatus,
    calcFee,
};
