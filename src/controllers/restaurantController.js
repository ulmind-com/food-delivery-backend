const Restaurant = require('../models/Restaurant');

// Helper to get the single restaurant instance
const getRestaurantInstance = async () => {
    let restaurant = await Restaurant.findOne();
    if (!restaurant) {
        restaurant = await Restaurant.create({ name: 'My Restaurant' });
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
        const { isOpen, name, address, location, deliveryRadius, gstIn, fssaiLicense, logo, mobile } = req.body;
        const restaurant = await getRestaurantInstance();

        restaurant.isOpen = isOpen !== undefined ? isOpen : restaurant.isOpen;
        restaurant.name = name || restaurant.name;
        restaurant.address = address || restaurant.address;
        if (location) restaurant.location = location;
        restaurant.deliveryRadius = deliveryRadius || restaurant.deliveryRadius;
        restaurant.gstIn = gstIn || restaurant.gstIn; // Update GST
        restaurant.fssaiLicense = fssaiLicense || restaurant.fssaiLicense; // Update FSSAI
        restaurant.logo = logo || restaurant.logo; // Update Logo
        restaurant.mobile = mobile || restaurant.mobile; // Update Mobile

        const updatedRestaurant = await restaurant.save();
        res.json(updatedRestaurant);
    } catch (error) {
        next(error);
    }
};

// @desc    Set restaurant location (lat/lng) - Admin
// @route   PUT /api/restaurant/location
// @access  Private/Admin
const setRestaurantLocation = async (req, res, next) => {
    try {
        const { lat, lng, address } = req.body;

        if (!lat || !lng) {
            res.status(400);
            throw new Error('lat and lng are required');
        }

        const restaurant = await getRestaurantInstance();
        restaurant.location = { lat: parseFloat(lat), lng: parseFloat(lng) };
        if (address) restaurant.address = address;

        const updated = await restaurant.save();

        res.json({
            message: 'Restaurant location updated successfully',
            location: updated.location,
            address: updated.address,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = { getRestaurant, updateRestaurant, setRestaurantLocation };
