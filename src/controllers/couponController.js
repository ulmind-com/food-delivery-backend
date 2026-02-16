const Coupon = require('../models/Coupon');
const User = require('../models/User');
const schedule = require('node-schedule');
const { sendCouponBroadcast } = require('../utils/email.service');

// @desc    Create a coupon
// @route   POST /api/coupons
// @access  Private/Admin
const createCoupon = async (req, res, next) => {
    try {
        const {
            code,
            description,
            discountType,
            discountAmount,
            minOrderValue,
            validFrom,
            validUntil,
            usageLimit,
            userUsageLimit,
        } = req.body;

        // basic validation
        if (new Date(validFrom) < new Date() && Math.abs(new Date(validFrom) - new Date()) > 60000) {
            // Allow if it's "just now" (within 1 min tolerance), else block past dates? 
            // Actually, standard practice: validFrom can be in the past (active immediately).
            // But for scheduling email, if it's in the past, we should send immediately.
        }

        if (new Date(validUntil) <= new Date(validFrom)) {
            res.status(400);
            throw new Error('End date must be after start date');
        }

        const couponExists = await Coupon.findOne({ code });

        if (couponExists) {
            res.status(400);
            throw new Error('Coupon already exists');
        }

        const coupon = await Coupon.create({
            code,
            description,
            discountType,
            discountAmount,
            minOrderValue,
            validFrom,
            validUntil,
            usageLimit,
            userUsageLimit,
        });

        // Scheduling Logic
        const startDate = new Date(validFrom);
        const now = new Date();

        const scheduleEmailBlast = async () => {
            console.log(`Starting Coupon Blast for ${coupon.code}`);
            try {
                const users = await User.find({}, 'email name');
                const chunkSize = 50;

                for (let i = 0; i < users.length; i += chunkSize) {
                    const chunk = users.slice(i, i + chunkSize);
                    // Updated to use the new template function
                    const promises = chunk.map(user => sendCouponBroadcast(user, coupon));
                    await Promise.all(promises);
                    console.log(`Sent batch ${i / chunkSize + 1}`);
                }
                console.log("Coupon Blast Sent Successfully");
            } catch (err) {
                console.error("Error in Coupon Blast:", err);
            }
        };

        // If validFrom is in the past (or close to now), send immediately.
        // let's say "close to now" is within last 1 minute or future is less than 1 min away?
        // Simpler: If startDate <= now, send immediately.
        if (startDate <= now) {
            scheduleEmailBlast(); // Run async, don't await blocking response
        } else {
            // Schedule it
            schedule.scheduleJob(startDate, scheduleEmailBlast);
            console.log(`Coupon blast scheduled for ${startDate}`);
        }

        res.status(201).json(coupon);
    } catch (error) {
        next(error);
    }
};

// @desc    Validate a coupon
// @route   POST /api/coupons/validate
// @access  Private
const validateCoupon = async (req, res, next) => {
    try {
        const { code, cartValue } = req.body;
        const coupon = await Coupon.findOne({ code, isActive: true });

        if (!coupon) {
            res.status(404);
            throw new Error('Invalid or inactive coupon code');
        }

        const currentDate = new Date();
        if (currentDate < coupon.validFrom || currentDate > coupon.validUntil) {
            res.status(400);
            throw new Error('Coupon is expired or not yet valid');
        }

        if (coupon.usageLimit !== null && coupon.usageLimit <= 0) {
            res.status(400);
            throw new Error('Coupon global usage limit exceeded');
        }

        // Min Order Value check
        if (cartValue < coupon.minOrderValue) {
            res.status(400);
            throw new Error(`Minimum order value of ₹${coupon.minOrderValue} required`);
        }

        // Logic to calculate discount
        let discount = 0;
        if (coupon.discountType === 'PERCENTAGE') {
            discount = (cartValue * coupon.discountAmount) / 100;
            // Optional: Cap the max discount amount if needed (not in requirements but good practice)
        } else {
            discount = coupon.discountAmount;
        }

        res.json({
            code: coupon.code,
            discountType: coupon.discountType,
            discountAmount: coupon.discountAmount,
            discount: discount,
            valid: true
        });
    } catch (error) {
        next(error);
    }
};

module.exports = { createCoupon, validateCoupon };
