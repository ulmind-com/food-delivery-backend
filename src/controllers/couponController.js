const Coupon = require('../models/Coupon');

// @desc    Create a coupon
// @route   POST /api/coupons
// @access  Private/Admin
const createCoupon = async (req, res, next) => {
    try {
        const {
            code,
            description,
            discountType,
            discountValue,
            validFrom,
            validUntil,
            usageLimit,
        } = req.body;

        const couponExists = await Coupon.findOne({ code });

        if (couponExists) {
            res.status(400);
            throw new Error('Coupon already exists');
        }

        const coupon = await Coupon.create({
            code,
            description,
            discountType,
            discountValue,
            validFrom,
            validUntil,
            usageLimit,
        });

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
        const { code } = req.body;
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
            throw new Error('Coupon usage limit exceeded');
        }

        res.json({
            code: coupon.code,
            discountType: coupon.discountType,
            discountValue: coupon.discountValue,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = { createCoupon, validateCoupon };
