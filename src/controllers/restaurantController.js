const Restaurant = require('../models/Restaurant');

// Helper to get the single restaurant instance
const getRestaurantInstance = async () => {
    let restaurant = await Restaurant.findOne();
    if (!restaurant) {
        restaurant = await Restaurant.create({ name: 'My Restaurant' }); // Default
    }
    return restaurant;
};

// @desc    Get restaurant info and status
// @route   GET /api/restaurant
// @access  Public
const getRestaurant = async (req, res, next) => {
    try {
        const restaurant = await getRestaurantInstance();
        res.json(restaurant);
    } catch (error) {
        next(error);
    }
};

// @desc    Update restaurant info (including Open/Close status)
// @route   PUT /api/restaurant
// @access  Private/Admin
const updateRestaurant = async (req, res, next) => {
    try {
        const { isOpen, name, address, location, deliveryRadius } = req.body;
        const restaurant = await getRestaurantInstance();

        restaurant.isOpen = isOpen !== undefined ? isOpen : restaurant.isOpen;
        restaurant.name = name || restaurant.name;
        restaurant.address = address || restaurant.address;
        if (location) restaurant.location = location;
        restaurant.deliveryRadius = deliveryRadius || restaurant.deliveryRadius;

        const updatedRestaurant = await restaurant.save();
        res.json(updatedRestaurant);
    } catch (error) {
        next(error);
    }
};

module.exports = { getRestaurant, updateRestaurant };
