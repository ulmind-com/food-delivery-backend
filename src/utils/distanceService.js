const geolib = require('geolib');

const RESTAURANT_COORDS = {
    latitude: parseFloat(process.env.RESTAURANT_LAT),
    longitude: parseFloat(process.env.RESTAURANT_LNG),
};

const calculateDeliveryFee = (userLat, userLng) => {
    if (!userLat || !userLng) {
        throw new Error('User coordinates are required');
    }

    const distanceInMeters = geolib.getDistance(RESTAURANT_COORDS, {
        latitude: parseFloat(userLat),
        longitude: parseFloat(userLng),
    });

    const distanceInKm = distanceInMeters / 1000;

    let deliveryCharge = 0;
    let deliverable = true;

    if (distanceInKm <= 5) {
        deliveryCharge = 30;
    } else if (distanceInKm <= 10) {
        deliveryCharge = 60;
    } else {
        deliverable = false;
        throw new Error('Location is too far for delivery (>10km)');
    }

    return {
        distance: `${distanceInKm.toFixed(2)} km`,
        deliveryCharge,
        deliverable,
    };
};

module.exports = { calculateDeliveryFee };
