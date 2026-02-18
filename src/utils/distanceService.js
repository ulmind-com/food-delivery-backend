const geolib = require('geolib');
const Restaurant = require('../models/Restaurant');

/**
 * Calculate distance in km between two lat/lng points.
 */
const getDistanceKm = (lat1, lng1, lat2, lng2) => {
    const distanceInMeters = geolib.getDistance(
        { latitude: parseFloat(lat1), longitude: parseFloat(lng1) },
        { latitude: parseFloat(lat2), longitude: parseFloat(lng2) }
    );
    return distanceInMeters / 1000;
};

/**
 * Calculate delivery fee based on user coords.
 * Uses restaurant location from DB if available, falls back to env vars.
 */
const calculateDeliveryFee = async (userLat, userLng) => {
    if (!userLat || !userLng) {
        throw new Error('User coordinates are required');
    }

    // Get restaurant location from DB (dynamic)
    const restaurant = await Restaurant.findOne();
    let restaurantLat = process.env.RESTAURANT_LAT;
    let restaurantLng = process.env.RESTAURANT_LNG;

    if (restaurant && restaurant.location && restaurant.location.lat && restaurant.location.lng) {
        restaurantLat = restaurant.location.lat;
        restaurantLng = restaurant.location.lng;
    }

    if (!restaurantLat || !restaurantLng) {
        throw new Error('Restaurant location not configured');
    }

    const distanceInKm = getDistanceKm(restaurantLat, restaurantLng, userLat, userLng);
    const deliveryRadius = (restaurant && restaurant.deliveryRadius) || 10;

    let deliveryCharge = 0;
    let deliverable = true;

    if (distanceInKm <= 5) {
        deliveryCharge = 30;
    } else if (distanceInKm <= deliveryRadius) {
        deliveryCharge = 60;
    } else {
        deliverable = false;
        throw new Error(`Location is too far for delivery (>${deliveryRadius}km)`);
    }

    return {
        distance: `${distanceInKm.toFixed(2)} km`,
        distanceKm: parseFloat(distanceInKm.toFixed(2)),
        deliveryCharge,
        deliverable,
    };
};

/**
 * Calculate distance between restaurant and a delivery address (for order display).
 * Returns null if restaurant or user coords are not available.
 */
const getOrderDistance = async (userLat, userLng) => {
    if (!userLat || !userLng) return null;

    const restaurant = await Restaurant.findOne();
    let restaurantLat = process.env.RESTAURANT_LAT;
    let restaurantLng = process.env.RESTAURANT_LNG;

    if (restaurant && restaurant.location && restaurant.location.lat && restaurant.location.lng) {
        restaurantLat = restaurant.location.lat;
        restaurantLng = restaurant.location.lng;
    }

    if (!restaurantLat || !restaurantLng) return null;

    const distanceInKm = getDistanceKm(restaurantLat, restaurantLng, userLat, userLng);
    return `${distanceInKm.toFixed(2)} km`;
};

module.exports = { calculateDeliveryFee, getOrderDistance, getDistanceKm };
