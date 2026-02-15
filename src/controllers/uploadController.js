const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const multer = require('multer');

// Configure Cloudinary
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Configure Storage
const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: 'food-delivery-app',
        allowed_formats: ['jpg', 'png', 'jpeg', 'webp'],
    },
});

const upload = multer({ storage: storage });

// @desc    Upload Image
// @route   POST /api/upload
// @access  Private/Admin
const uploadImage = (req, res) => {
    if (req.file) {
        res.json({
            url: req.file.path,
            message: 'Image uploaded successfully',
        });
    } else {
        res.status(400);
        throw new Error('Image upload failed');
    }
};

module.exports = { upload, uploadImage };
