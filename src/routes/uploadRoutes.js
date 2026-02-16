const express = require('express');
const router = express.Router();
const { upload, uploadImage } = require('../controllers/uploadController');
const { protect, admin } = require('../middleware/authMiddleware');

/**
 * @swagger
 * tags:
 *   name: Uploads
 *   description: File upload management
 */

/**
 * @swagger
 * /api/upload:
 *   post:
 *     summary: Upload an image (Profile or Product)
 *     description: Upload an image file. Returns the URL. Authenticated users can use this for profile pictures; Admins for products.
 *     tags: [Uploads]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Image uploaded successfully
 *       400:
 *         description: Image upload failed
 *       401:
 *         description: Not authorized
 *       401:
 *         description: Not authorized
 */
router.post('/', protect, upload.single('image'), uploadImage);

module.exports = router;
