const Order = require('../models/Order');

// @desc    Get Admin Dashboard Stats
// @route   GET /api/admin/dashboard
// @access  Private/Admin
const getDashboardStats = async (req, res, next) => {
    try {
        // 1. Total Revenue (Sum of 'finalAmount' for 'DELIVERED' or 'PAID' orders)
        // Note: Assuming 'PAID' paymentStatus signifies revenue, or 'DELIVERED' orderStatus.
        // Let's use orderStatus = 'DELIVERED' for actual completed revenue, or paymentStatus = 'PAID'.
        // The requirement says: "Sum of all 'PAID' or 'DELIVERED' orders".

        const revenue = await Order.aggregate([
            {
                $match: {
                    $or: [{ paymentStatus: 'PAID' }, { orderStatus: 'DELIVERED' }],
                },
            },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: '$finalAmount' },
                },
            },
        ]);

        // 2. Total Orders Count
        const totalOrders = await Order.countDocuments();

        // 3. Top Selling Items
        const topSellingItems = await Order.aggregate([
            { $unwind: '$items' },
            {
                $group: {
                    _id: '$items.product',
                    totalQuantity: { $sum: '$items.quantity' },
                },
            },
            { $sort: { totalQuantity: -1 } },
            { $limit: 3 }, // Top 3
            {
                $lookup: {
                    from: 'products',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'productDetails',
                },
            },
            {
                $project: {
                    _id: 1,
                    totalQuantity: 1,
                    name: { $arrayElemAt: ['$productDetails.name', 0] },
                    imageURL: { $arrayElemAt: ['$productDetails.imageURL', 0] },
                },
            },
        ]);

        // 4. Recent 5 Orders
        const recentOrders = await Order.find()
            .sort({ createdAt: -1 })
            .limit(5)
            .populate('customer', 'name');

        res.json({
            totalRevenue: revenue[0] ? revenue[0].totalRevenue : 0,
            totalOrders,
            topSellingItems,
            recentOrders,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = { getDashboardStats };
