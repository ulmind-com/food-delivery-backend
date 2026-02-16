const express = require('express');
const router = express.Router();
const {
    createReview,
    getReviewStats,
} = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');

/**
 * @swagger
 * tags:
 *   name: Reviews
 *   description: Review management
 */

/**
 * @swagger
 * /api/reviews:
 *   post:
 *     summary: Create a new review
 *     tags: [Reviews]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - orderId
 *               - rating
 *             properties:
 *               orderId:
 *                 type: string
 *               rating:
 *                 type: number
 *               comment:
 *                 type: string
 *     responses:
 *       201:
 *         description: Review created successfully
 *       400:
 *         description: Order not delivered or already reviewed
 *       401:
 *         description: Not authorized
 */
router.route('/').post(protect, createReview);

/**
 * @swagger
 * /api/reviews/stats:
 *   get:
 *     summary: Get review statistics
 *     tags: [Reviews]
 *     responses:
 *       200:
 *         description: Review stats retrieved successfully
 */
router.route('/stats').get(getReviewStats);

module.exports = router;
