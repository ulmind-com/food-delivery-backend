const Product = require('../models/Product');

// @desc    Get all products with filters
// @route   GET /api/menu
// @access  Public
const getProducts = async (req, res, next) => {
    try {
        const { keyword, category, type } = req.query;
        let query = { isAvailable: true };

        if (keyword) {
            query.$or = [
                { name: { $regex: keyword, $options: 'i' } },
                { description: { $regex: keyword, $options: 'i' } }
            ];
        }

        if (type) {
            query.type = type;
        }

        if (category) {
            // If category is passed as name, we need to find the ID first
            // Assuming frontend passes Category Name for better URL readability, or handle both.
            // Here implementing logic to find category by name if 'category' param is provided.
            // However, to keep it efficient, if the frontend passes the ID, we can directly use it.
            // Let's support Name lookup.
            const Category = require('../models/Category');
            const categoryDoc = await Category.findOne({ name: { $regex: new RegExp(`^${category}$`, 'i') } }); // Exact match case insensitive

            if (categoryDoc) {
                query.category = categoryDoc._id;
            } else {
                // If category name provided but not found, return empty list or ignore? 
                // Better to return empty list as filter didn't match.
                return res.json([]);
            }
        }

        const products = await Product.find(query).populate('category', 'name');

        res.json(products);
    } catch (error) {
        next(error);
    }
};

// @desc    Create a product
// @route   POST /api/menu
// @access  Private/Admin
const createProduct = async (req, res, next) => {
    try {
        const {
            name,
            description,
            category,
            imageURL,
            type,
            variants,
            isAvailable,
        } = req.body;

        const product = new Product({
            name,
            description,
            category,
            imageURL,
            type,
            variants,
            isAvailable,
        });

        const createdProduct = await product.save();
        res.status(201).json(createdProduct);
    } catch (error) {
        next(error);
    }
};

// @desc    Update a product
// @route   PUT /api/menu/:id
// @access  Private/Admin
const updateProduct = async (req, res, next) => {
    try {
        const {
            name,
            description,
            category,
            imageURL,
            type,
            variants,
            isAvailable,
        } = req.body;

        const product = await Product.findById(req.params.id);

        if (product) {
            product.name = name || product.name;
            product.description = description || product.description;
            product.category = category || product.category;
            product.imageURL = imageURL || product.imageURL;
            product.type = type || product.type;
            product.variants = variants || product.variants;
            product.isAvailable =
                isAvailable !== undefined ? isAvailable : product.isAvailable;

            const updatedProduct = await product.save();
            res.json(updatedProduct);
        } else {
            res.status(404);
            throw new Error('Product not found');
        }
    } catch (error) {
        next(error);
    }
};

module.exports = { getProducts, createProduct, updateProduct };
