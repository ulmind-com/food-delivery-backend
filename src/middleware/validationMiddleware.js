const { body, validationResult } = require('express-validator');

const validate = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    next();
};

const registerValidationRules = () => {
    return [
        body('name').notEmpty().withMessage('Name is required'),
        body('email').isEmail().withMessage('Please include a valid email'),
        body('password')
            .isLength({ min: 6 })
            .withMessage('Password must be at least 6 characters'),
        body('mobile')
            .isLength({ min: 10, max: 15 })
            .withMessage('Mobile number must be between 10 and 15 digits'),
    ];
};

const orderValidationRules = () => {
    return [
        body('items')
            .isArray({ min: 1 })
            .withMessage('Order items must be a non-empty array'),
        body('items.*.product')
            .notEmpty()
            .withMessage('Product ID is required for each item'),
        body('items.*.quantity')
            .isInt({ min: 1 })
            .withMessage('Quantity must be at least 1'),
        body('totalAmount').isNumeric().withMessage('Total amount must be a number'),
        body('finalAmount').isNumeric().withMessage('Final amount must be a number'),
        body('deliveryAddress').notEmpty().withMessage('Delivery address is required'),
        body('paymentMethod')
            .isIn(['COD', 'ONLINE'])
            .withMessage('Invalid payment method'),
    ];
};

module.exports = {
    validate,
    registerValidationRules,
    orderValidationRules,
};
