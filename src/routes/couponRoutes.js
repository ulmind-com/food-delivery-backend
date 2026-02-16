const express = require('express');
const router = express.Router();
const {
    createCoupon,
    validateCoupon,
} = require('../controllers/couponController');
const { protect, admin } = require('../middleware/authMiddleware');

/**
 * @swagger
 * tags:
 *   name: Coupons
 *   description: Coupon management
 */

/**
 * @swagger
 * /api/coupons:
 *   post:
 *     summary: Create a new coupon (Admin)
 *     tags: [Coupons]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - code
 *               - discountType
 *               - discountAmount
 *               - minOrderValue
 *             properties:
 *               code:
 *                 type: string
 *               description:
 *                 type: string
 *               discountType:
 *                 type: string
 *                 enum: [PERCENTAGE, FLAT]
 *               discountAmount:
 *                 type: number
 *               minOrderValue:
 *                 type: number
 *               validFrom:
 *                 type: string
 *                 format: date-time
 *               validUntil:
 *                 type: string
 *                 format: date-time
 *               usageLimit:
 *                 type: number
 *     responses:
 *       201:
 *         description: Coupon created successfully
 *       400:
 *         description: Coupon already exists or invalid data
 *       401:
 *         description: Not authorized
 *       403:
 *         description: Not authorized as admin
 */
router.post('/', protect, admin, createCoupon);

/**
 * @swagger
 * /api/coupons/validate:
 *   post:
 *     summary: Validate a coupon
 *     tags: [Coupons]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - code
 *               - cartValue
 *             properties:
 *               code:
 *                 type: string
 *               cartValue:
 *                 type: number
 *     responses:
 *       200:
 *         description: Coupon is valid
 *       404:
 *         description: Invalid coupon code
 *       400:
 *         description: Coupon expired or conditions not met
 */
router.post('/validate', protect, validateCoupon);

module.exports = router;
