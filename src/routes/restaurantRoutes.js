const express = require('express');
const router = express.Router();
const {
    getRestaurant,
    updateRestaurant,
} = require('../controllers/restaurantController');
const { protect, admin } = require('../middleware/authMiddleware');

/**
 * @swagger
 * tags:
 *   name: Restaurant
 *   description: Restaurant settings and status
 */

/**
 * @swagger
 * /api/restaurant:
 *   get:
 *     summary: Get restaurant info and status
 *     tags: [Restaurant]
 *     responses:
 *       200:
 *         description: Restaurant info
 *   put:
 *     summary: Update restaurant settings (Admin)
 *     tags: [Restaurant]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               isOpen:
 *                 type: boolean
 *               name:
 *                 type: string
 *               address:
 *                 type: string
 *               deliveryRadius:
 *                 type: number
 *     responses:
 *       200:
 *         description: Updated successfully
 *       401:
 *         description: Not authorized
 *       403:
 *         description: Not authorized as admin
 */
router.route('/')
    .get(getRestaurant)
    .put(protect, admin, updateRestaurant);

module.exports = router;
