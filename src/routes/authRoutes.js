const express = require('express');
const router = express.Router();
const { registerUser, authUser } = require('../controllers/authController');

const {
    registerValidationRules,
    validate,
} = require('../middleware/validationMiddleware');

router.post('/register', registerValidationRules(), validate, registerUser);
router.post('/login', authUser);

module.exports = router;
