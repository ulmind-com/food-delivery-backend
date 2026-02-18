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
            required: true,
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
            enum: ['COD', 'ONLINE'],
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
