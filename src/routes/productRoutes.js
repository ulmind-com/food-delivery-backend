const express = require('express');
const router = express.Router();
const {
    getProducts,
    createProduct,
    updateProduct,
} = require('../controllers/productController');
const { protect, admin } = require('../middleware/authMiddleware');

/**
 * @swagger
 * tags:
 *   name: Menu
 *   description: Product and Menu management
 */

/**
 * @swagger
 * /api/menu:
 *   get:
 *     summary: Get all products
 *     tags: [Menu]
 *     parameters:
 *       - in: query
 *         name: keyword
 *         schema:
 *           type: string
 *         description: Search keyword
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter by category name
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *         description: Filter by type (Veg/Non-Veg)
 *     responses:
 *       200:
 *         description: List of products
 *   post:
 *     summary: Create a new product
 *     tags: [Menu]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - description
 *               - category
 *               - imageURL
 *               - type
 *               - isAvailable
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               category:
 *                 type: string
 *               imageURL:
 *                 type: string
 *               type:
 *                 type: string
 *               isAvailable:
 *                 type: boolean
 *               variants:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     name:
 *                       type: string
 *                     price:
 *                       type: number
 *     responses:
 *       201:
 *         description: Product created successfully
 *       401:
 *         description: Not authorized
 */
router.route('/').get(getProducts).post(protect, admin, createProduct);

/**
 * @swagger
 * /api/menu/{id}:
 *   put:
 *     summary: Update a product
 *     tags: [Menu]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Product ID
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *     responses:
 *       200:
 *         description: Product updated successfully
 *       404:
 *         description: Product not found
 */
router.route('/:id').put(protect, admin, updateProduct);

module.exports = router;
