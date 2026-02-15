const User = require('../models/User');
const Order = require('../models/Order');

// @desc    Get user profile & order stats
// @route   GET /api/users/profile
// @access  Private
const getUserProfile = async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id).select('-password');

        if (user) {
            // Fetch recent 3 orders for summary
            const recentOrders = await Order.find({ customer: req.user._id })
                .sort({ createdAt: -1 })
                .limit(3);

            res.json({
                user,
                recentOrders,
            });
        } else {
            res.status(404);
            throw new Error('User not found');
        }
    } catch (error) {
        next(error);
    }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
const updateUserProfile = async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id);

        if (user) {
            user.name = req.body.name || user.name;
            user.mobile = req.body.mobile || user.mobile;

            // Update address if provided (assuming single address update for simplicity or add to array)
            // Requirement: "Allow users to update Name/Address"
            // Let's assume updating the first address or adding if empty, for simplicity in this "Pro" upgrade.
            if (req.body.address) {
                // If body.address is object
                if (user.savedAddresses.length > 0) {
                    // Update first one
                    Object.assign(user.savedAddresses[0], req.body.address);
                } else {
                    user.savedAddresses.push(req.body.address);
                }
            }

            if (req.body.password) {
                user.password = req.body.password;
            }

            const updatedUser = await user.save();

            res.json({
                _id: updatedUser._id,
                name: updatedUser.name,
                email: updatedUser.email,
                role: updatedUser.role,
                mobile: updatedUser.mobile,
                savedAddresses: updatedUser.savedAddresses,
                token: req.headers.authorization.split(' ')[1], // Return same token
            });
        } else {
            res.status(404);
            throw new Error('User not found');
        }
    } catch (error) {
        next(error);
    }
};

module.exports = { getUserProfile, updateUserProfile };
