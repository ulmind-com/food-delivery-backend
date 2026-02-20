const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema(
    {
        isOpen: {
            type: Boolean,
            default: true,
        },
        name: {
            type: String,
            default: 'My Restaurant',
        },
        address: {
            type: String,
        },
        location: {
            lat: Number,
            lng: Number,
        },
        deliveryRadius: {
            type: Number,
            default: 10, // km
        },
        gstIn: {
            type: String,
            default: null,
        },
        fssaiLicense: {
            type: String,
            default: null,
        },
        logo: {
            type: String,
            default: null, // URL to logo
        },
        mobile: {
            type: String,
            default: null, // Contact number for the restaurant
        },
    },
    {
        timestamps: true,
    }
);

// Singleton pattern: ensure only one document exists??
// Or just handle it in controller.

const Restaurant = mongoose.model('Restaurant', restaurantSchema);

module.exports = Restaurant;
