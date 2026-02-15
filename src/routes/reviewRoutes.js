const express = require('express');
const router = express.Router();
const {
    createReview,
    getReviewStats,
} = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');

router.route('/').post(protect, createReview);
router.route('/stats').get(getReviewStats);

module.exports = router;
