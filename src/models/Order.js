const mongoose = require('mongoose');
const Counter = require('./Counter');

const orderSchema = new mongoose.Schema(
    {
        customId: {
            type: String,
            unique: true,
        },
        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: false, // Optional for POS Walk-in orders
        },
        customerName: { type: String }, // For POS Walk-in
        customerMobile: { type: String }, // For POS Walk-in
        orderType: {
            type: String,
            enum: ['ONLINE', 'POS'],
            default: 'ONLINE',
        },
        items: [
            {
                product: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: 'Product',
                    required: true,
                },
                variant: {
                    type: String, // e.g. 'Half', 'Full', or just 'Standard'
                    required: true,
                },
                quantity: {
                    type: Number,
                    required: true,
                    min: 1,
                },
                price: {
                    type: Number, // Price at time of order
                    required: true,
                },
                cgst: Number,
                sgst: Number,
                igst: Number,
                hsnCode: String,
            },
        ],
        totalAmount: {
            type: Number,
            required: true,
        },
        discountApplied: {
            type: Number,
            default: 0,
        },
        finalAmount: {
            type: Number,
            required: true,
        },
        // Tax Breakdowns
        taxAmount: { type: Number, default: 0 },
        cgstTotal: { type: Number, default: 0 },
        sgstTotal: { type: Number, default: 0 },
        igstTotal: { type: Number, default: 0 },
        deliveryFee: { type: Number, default: 0 },
        deliveryAddress: {
            addressLine1: String,
            addressLine2: String,
            city: String,
            state: String,
            postalCode: String,
            country: String,
            mobile: String,
        },
        // GPS coordinates for the delivery location (used for map display)
        deliveryCoordinates: {
            lat: Number,
            lng: Number,
        },
        paymentMethod: {
            type: String,
            // Expanded to include POS offline payment methods
            enum: ['COD', 'ONLINE', 'CASH', 'UPI', 'CARD'],
            required: true,
        },
        paymentStatus: {
            type: String,
            enum: ['PENDING', 'PAID', 'FAILED'], // Added FAILED
            default: 'PENDING',
        },
        razorpayOrderId: {
            type: String,
        },
        razorpayPaymentId: {
            type: String,
        },
        razorpaySignature: {
            type: String,
        },
        review: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Review'
        },
        orderStatus: {
            type: String,
            enum: [
                'PLACED',
                'ACCEPTED',
                'PREPARING',
                'OUT_FOR_DELIVERY',
                'DELIVERED',
                'CANCELLED',
            ],
            default: 'PLACED',
        },
        cancellationReason: {
            type: String, // Reason for cancellation (User or Admin provided)
        },
        deliveryInstruction: {
            type: String, // Special instructions from user (e.g. "Leave at door", "Dont ring bell")
        },
    },
    {
        timestamps: true,
    }
);

// Pre-save hook to generate customId
orderSchema.pre('save', async function () {
    if (!this.isNew) return;

    try {
        const counter = await Counter.findOneAndUpdate(
            { id: 'orderId' },
            { $inc: { seq: 1 } },
            { new: true, upsert: true }
        );

        this.customId = `ORD-${counter.seq}`;
    } catch (error) {
        throw error;
    }
});

const Order = mongoose.model('Order', orderSchema);

module.exports = Order;
