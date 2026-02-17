const User = require('../models/User');

// @desc    Get logged-in user's addresses
// @route   GET /api/users/addresses
// @access  Private
const getAddresses = async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id);
        res.json(user.savedAddresses);
    } catch (error) {
        next(error);
    }
};

// @desc    Add a new address
// @route   POST /api/users/addresses
// @access  Private
const addAddress = async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id);

        if (!user) {
            res.status(404);
            throw new Error('User not found');
        }

        const newAddress = {
            addressLine1: req.body.addressLine1,
            addressLine2: req.body.addressLine2,
            city: req.body.city,
            state: req.body.state,
            postalCode: req.body.postalCode,
            country: req.body.country,
            mobile: req.body.mobile || user.mobile, // Use user mobile as default if not provided
            coordinates: req.body.coordinates // Optional { lat, lng }
        };

        user.savedAddresses.push(newAddress);
        await user.save();

        res.status(201).json(user.savedAddresses);
    } catch (error) {
        next(error);
    }
};

// @desc    Update an address
// @route   PUT /api/users/addresses/:id
// @access  Private
const updateAddress = async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id);

        if (!user) {
            res.status(404);
            throw new Error('User not found');
        }

        const address = user.savedAddresses.id(req.params.id);

        if (!address) {
            res.status(404);
            throw new Error('Address not found');
        }

        // Update fields
        address.addressLine1 = req.body.addressLine1 || address.addressLine1;
        address.addressLine2 = req.body.addressLine2 || address.addressLine2;
        address.city = req.body.city || address.city;
        address.state = req.body.state || address.state;
        address.postalCode = req.body.postalCode || address.postalCode;
        address.country = req.body.country || address.country;
        if (req.body.mobile) address.mobile = req.body.mobile;
        if (req.body.coordinates) address.coordinates = req.body.coordinates;

        await user.save();
        res.json(user.savedAddresses);
    } catch (error) {
        next(error);
    }
};

// @desc    Delete an address
// @route   DELETE /api/users/addresses/:id
// @access  Private
const deleteAddress = async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id);

        if (!user) {
            res.status(404);
            throw new Error('User not found');
        }

        // Mongoose pull
        user.savedAddresses.pull({ _id: req.params.id });
        await user.save();

        res.json(user.savedAddresses);
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAddresses,
    addAddress,
    updateAddress,
    deleteAddress
};
