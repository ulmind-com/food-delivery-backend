const express = require('express');
const router = express.Router();
const {
    getRestaurant,
    updateRestaurant,
    setRestaurantLocation,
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
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 _id:
 *                   type: string
 *                 name:
 *                   type: string
 *                 isOpen:
 *                   type: boolean
 *                 address:
 *                   type: string
 *                 deliveryRadius:
 *                   type: number
 *                 logo:
 *                   type: string
 *                 mobile:
 *                   type: string
 *                   description: Restaurant contact number
 *                 location:
 *                   type: object
 *                   properties:
 *                     lat:
 *                       type: number
 *                     lng:
 *                       type: number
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
 *               logo:
 *                 type: string
 *               mobile:
 *                 type: string
 *                 description: Restaurant contact mobile number
 *               gstIn:
 *                 type: string
 *               fssaiLicense:
 *                 type: string
 *               location:
 *                 type: object
 *                 properties:
 *                   lat:
 *                     type: number
 *                   lng:
 *                     type: number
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

/**
 * @swagger
 * /api/restaurant/location:
 *   put:
 *     summary: Set restaurant GPS location (Admin - for map picker)
 *     tags: [Restaurant]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - lat
 *               - lng
 *             properties:
 *               lat:
 *                 type: number
 *                 description: Latitude from map picker or geolocation
 *               lng:
 *                 type: number
 *                 description: Longitude from map picker or geolocation
 *               address:
 *                 type: string
 *                 description: Optional human-readable address label
 *     responses:
 *       200:
 *         description: Location updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 location:
 *                   type: object
 *                   properties:
 *                     lat:
 *                       type: number
 *                     lng:
 *                       type: number
 *                 address:
 *                   type: string
 *       400:
 *         description: lat and lng are required
 *       401:
 *         description: Not authorized
 *       403:
 *         description: Not authorized as admin
 */
router.put('/location', protect, admin, setRestaurantLocation);

module.exports = router;
