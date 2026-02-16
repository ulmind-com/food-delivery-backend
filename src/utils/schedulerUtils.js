const schedule = require('node-schedule');
const Coupon = require('../models/Coupon');
const User = require('../models/User');
const { sendCouponBroadcast } = require('./email.service');

const rescheduleCouponBlasts = async () => {
    try {
        const now = new Date();
        // Find coupons that are active and have validFrom in the future
        const pendingCoupons = await Coupon.find({
            isActive: true,
            validFrom: { $gt: now }
        });

        console.log(`Found ${pendingCoupons.length} pending coupon blasts to reschedule.`);

        pendingCoupons.forEach(coupon => {
            const startDate = new Date(coupon.validFrom);

            schedule.scheduleJob(startDate, async () => {
                console.log(`Executing Scheduled Coupon Blast for ${coupon.code}`);
                try {
                    const users = await User.find({}, 'email name');
                    const chunkSize = 50; // Batch size

                    for (let i = 0; i < users.length; i += chunkSize) {
                        const chunk = users.slice(i, i + chunkSize);
                        const promises = chunk.map(user => sendCouponBroadcast(user, coupon));
                        await Promise.all(promises);
                        console.log(`Sent batch ${i / chunkSize + 1} for ${coupon.code}`);
                    }
                    console.log(`Coupon Blast Sent Successfully for ${coupon.code}`);
                } catch (err) {
                    console.error(`Error in Scheduled Coupon Blast for ${coupon.code}:`, err);
                }
            });

            console.log(`Rescheduled blast for ${coupon.code} at ${startDate}`);
        });

    } catch (error) {
        console.error('Error rescheduling coupon blasts:', error);
    }
};

module.exports = { rescheduleCouponBlasts };
