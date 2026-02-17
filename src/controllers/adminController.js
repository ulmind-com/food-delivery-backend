const Order = require('../models/Order');
const User = require('../models/User');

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

// @desc    Get Advanced Analytics (Custom Date Range)
// @route   GET /api/admin/analytics
// @access  Private/Admin
const getAnalytics = async (req, res, next) => {
    try {
        let { startDate, endDate } = req.query;

        // Default to Today if no dates provided
        if (!startDate || !endDate) {
            const now = new Date();
            const startOfDay = new Date(now.setHours(0, 0, 0, 0));
            const endOfDay = new Date(now.setHours(23, 59, 59, 999));
            startDate = startOfDay.toISOString();
            endDate = endOfDay.toISOString();
        }

        const start = new Date(startDate);
        const end = new Date(endDate);

        // 1. Revenue (Only PAID orders: Online PAID or COD Delivered/Paid)
        const revenueStats = await Order.aggregate([
            {
                $match: {
                    createdAt: { $gte: start, $lte: end },
                    paymentStatus: 'PAID'
                }
            },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: '$finalAmount' },
                    count: { $sum: 1 }
                }
            }
        ]);

        // 2. Total Orders (Volume)
        const totalOrders = await Order.countDocuments({
            createdAt: { $gte: start, $lte: end }
        });

        // 3. New Signups (Details)
        const newUsers = await User.find({
            createdAt: { $gte: start, $lte: end },
            role: 'Customer'
        }).select('name email mobile createdAt profileImage').sort({ createdAt: -1 });

        // 4. Top Selling Items (in this period)
        const topItems = await Order.aggregate([
            {
                $match: {
                    createdAt: { $gte: start, $lte: end },
                    orderStatus: { $ne: 'CANCELLED' }
                }
            },
            { $unwind: '$items' },
            {
                $group: {
                    _id: '$items.product',
                    totalSold: { $sum: '$items.quantity' },
                    revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
                }
            },
            { $sort: { totalSold: -1 } },
            { $limit: 5 },
            {
                $lookup: {
                    from: 'products',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'product'
                }
            },
            {
                $project: {
                    _id: 1,
                    name: { $arrayElemAt: ['$product.name', 0] }, // Fix: Get name from lookup
                    totalSold: 1,
                    revenue: 1,
                    imageURL: { $arrayElemAt: ['$product.imageURL', 0] }
                }
            }
        ]);

        // 5. Order Status Breakdown
        const statusBreakdownAgg = await Order.aggregate([
            {
                $match: {
                    createdAt: { $gte: start, $lte: end }
                }
            },
            {
                $group: {
                    _id: '$orderStatus',
                    count: { $sum: 1 }
                }
            }
        ]);

        // Ensure all statuses are present
        const allStatuses = ['PLACED', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'];
        const statusBreakdown = {};
        allStatuses.forEach(s => statusBreakdown[s] = 0); // Init 0

        statusBreakdownAgg.forEach(item => {
            statusBreakdown[item._id] = item.count;
        });

        res.json({
            period: { startDate: start, endDate: end },
            revenue: revenueStats[0] ? revenueStats[0].totalRevenue : 0,
            paidOrdersCount: revenueStats[0] ? revenueStats[0].count : 0,
            totalOrders,
            newUsersCount: newUsers.length,
            newUsers: newUsers, // Exposed details
            topItems,
            statusBreakdown
        });

    } catch (error) {
        next(error);
    }
};

module.exports = { getDashboardStats, getAnalytics };
