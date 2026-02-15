const request = require('supertest');
const mongoose = require('mongoose');
require('dotenv').config();
const crypto = require('crypto'); // Added for signature generation
const app = require('../src/app');
const User = require('../src/models/User');
const Order = require('../src/models/Order');
const Product = require('../src/models/Product');
const Category = require('../src/models/Category');
const Review = require('../src/models/Review');

// Mock Socket.IO
app.set('io', {
    to: jest.fn().mockReturnThis(),
    emit: jest.fn(),
});

// Mock external services
jest.mock('razorpay', () => {
    return jest.fn().mockImplementation(() => {
        return {
            orders: {
                create: jest.fn().mockResolvedValue({
                    id: 'order_mock_123',
                    currency: 'INR',
                    amount: 50000,
                }),
            },
        };
    });
});

jest.mock('cloudinary', () => {
    return {
        v2: {
            config: jest.fn(),
            uploader: {
                upload: jest.fn().mockResolvedValue({
                    secure_url: 'https://mock-cloudinary.com/image.jpg',
                }),
            },
        },
    };
});

// Mock Multer to bypass actual file upload
jest.mock('multer', () => {
    const multer = () => ({
        single: () => (req, res, next) => {
            req.file = {
                path: 'mock/path/image.jpg',
                filename: 'image.jpg',
            };
            next();
        },
    });
    multer.diskStorage = () => { };
    return multer;
});

// Mock Nodemailer
jest.mock('nodemailer', () => ({
    createTransport: jest.fn().mockReturnValue({
        sendMail: jest.fn().mockResolvedValue({
            messageId: 'mock-email-id',
        }),
    }),
}));

describe('Full System E2E', () => {
    let adminToken;
    let userToken;
    let categoryId;
    let productId;
    let orderId;

    beforeAll(async () => {
        // Connect to DB
        // NOTE: We rely on the env vars used in src/config/db or existing connection
        // But since we import app, server.js isn't running, so we must connect manually here
        // or ensure app.js doesn't connect.
        // server.js calls connectDB. app.js does not.
        // So we need to connect here.
        await mongoose.connect(process.env.MONGO_URI);
    });

    afterAll(async () => {
        // Cleanup
        await User.deleteMany({});
        await Order.deleteMany({});
        await Product.deleteMany({});
        await Category.deleteMany({});
        await Review.deleteMany({});
        await mongoose.connection.close();
    });

    describe('Step A: Authentication & User Setup', () => {
        it('should register a Customer', async () => {
            const res = await request(app).post('/api/auth/register').send({
                name: 'Test Customer',
                email: 'customer@test.com',
                password: 'password123',
                mobile: '1234567890',
            });
            expect(res.statusCode).toEqual(201);
        });

        it('should register an Admin', async () => {
            // Need to ensure the first user or specific flag makes them admin?
            // The prompt implies we just register and then login.
            // Wait, usually the first user isn't auto-admin unless logic exists.
            // Or we pass a secret/role.
            // Checking User model, role defaults to 'Customer'.
            // I'll assume for test purposes we can pass 'role': 'Admin' in register if allowed,
            // or I might need to manually update it in DB if the API doesn't allow setting role (security).
            // Let's try passing role 'Admin'. If that fails (security), I'll update via Mongoose.

            const res = await request(app).post('/api/auth/register').send({
                name: 'Test Admin',
                email: 'admin@test.com',
                password: 'password123',
                mobile: '0987654321',
                role: 'Admin' // Hoping validation allows this or we hack it
            });
            expect(res.statusCode).toEqual(201);

            // Force Admin role just in case API ignores it
            await User.updateOne({ email: 'admin@test.com' }, { role: 'Admin' });
        });

        it('should login as Admin', async () => {
            const res = await request(app).post('/api/auth/login').send({
                email: 'admin@test.com',
                password: 'password123',
            });
            expect(res.statusCode).toEqual(200);
            expect(res.body).toHaveProperty('token');
            adminToken = res.body.token;
        });

        it('should login as Customer', async () => {
            const res = await request(app).post('/api/auth/login').send({
                email: 'customer@test.com',
                password: 'password123',
            });
            expect(res.statusCode).toEqual(200);
            expect(res.body).toHaveProperty('token');
            userToken = res.body.token;
        });
    });

    describe('Step B: Menu Management (Admin)', () => {
        it('should create a Category', async () => {
            const res = await request(app)
                .post('/api/categories')
                .set('Authorization', `Bearer ${adminToken}`)
                .send({
                    name: 'Pizza',
                    imageURL: 'http://mock.com/cat.jpg' // Required by schema
                });
            expect(res.statusCode).toEqual(201);
            categoryId = res.body._id;
        });

        it('should add a Product', async () => {
            const res = await request(app)
                .post('/api/menu')
                .set('Authorization', `Bearer ${adminToken}`)
                .send({
                    name: 'Margherita Pizza',
                    description: 'Cheese and Tomato',
                    category: categoryId,
                    type: 'Veg',
                    price: 200, // Legacy field or schema might need it? 
                    // Wait, schema has `variants`. Let's provide both to be safe or check schema.
                    // Schema: variants required.
                    variants: [{ name: 'Regular', price: 200 }],
                    isAvailable: true,
                    imageURL: 'http://mock.com/pizza.jpg'
                });
            expect(res.statusCode).toEqual(201);
            productId = res.body._id;
        });
    });

    describe('Step C: Geo-Location & Pricing', () => {
        it('should calculate delivery fee', async () => {
            const res = await request(app)
                .post('/api/orders/calc-fee')
                // .set('Authorization', `Bearer ${userToken}`) // It's public per implementation
                .send({
                    lat: 28.635, // Near the env coordinates
                    lng: 77.220
                });
            expect(res.statusCode).toEqual(200);
            expect(res.body).toHaveProperty('deliveryCharge');
            expect(res.body).toHaveProperty('distance');
            expect(res.body.deliverable).toBe(true);
        });
    });

    describe('Step D: Order Placement & Payment', () => {
        it('should initialize payment', async () => {
            const res = await request(app)
                .post('/api/payment/create-order')
                .set('Authorization', `Bearer ${userToken}`)
                .send({
                    amount: 500
                });
            // If payment Routes not implemented fully, this might fail.
            // Controller for payment usually creates razorpay order.
            expect(res.statusCode).toEqual(200);
        });

        it('should place an order', async () => {
            const res = await request(app)
                .post('/api/orders')
                .set('Authorization', `Bearer ${userToken}`)
                .send({
                    items: [
                        {
                            product: productId,
                            variant: 'Regular',
                            quantity: 2,
                            price: 200
                        }
                    ],
                    totalAmount: 400,
                    finalAmount: 430, // + delivery
                    deliveryAddress: '123 Test St',
                    paymentMethod: 'ONLINE',
                    // Lat/Lng needed for order if schema enforced?
                    // Schema checks: address is string. user saved address has coords.
                    // Let's assume passed data is sufficient.
                });
            expect(res.statusCode).toEqual(201);
            orderId = res.body._id;
        });

        it('should verify payment', async () => {
            const razorpay_order_id = 'order_mock_123';
            const razorpay_payment_id = 'pay_mock_123';

            // Generate valid signature
            const body = razorpay_order_id + '|' + razorpay_payment_id;
            const expectedSignature = crypto
                .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
                .update(body.toString())
                .digest('hex');

            const res = await request(app)
                .post('/api/payment/verify')
                .set('Authorization', `Bearer ${userToken}`)
                .send({
                    razorpay_order_id,
                    razorpay_payment_id,
                    razorpay_signature: expectedSignature,
                    orderId: orderId
                });

            // Note: Verify logic might just check sig. We need to manually update order to PAID if verify doesn't?
            // Usually verify controller updates the Order.
            expect(res.statusCode).toEqual(200);

            const order = await Order.findById(orderId);
            expect(order.paymentStatus).toBe('PAID');
        });
    });

    describe('Step E: Order Fulfillment (Admin)', () => {
        it('should update status to PREPARING', async () => {
            const res = await request(app)
                .put(`/api/admin/orders/${orderId}/status`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ status: 'PREPARING' });
            expect(res.statusCode).toEqual(200);
            expect(res.body.orderStatus).toBe('PREPARING');
        });

        it('should update status to OUT_FOR_DELIVERY', async () => {
            const res = await request(app)
                .put(`/api/admin/orders/${orderId}/status`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ status: 'OUT_FOR_DELIVERY' });
            expect(res.statusCode).toEqual(200);
        });

        it('should update status to DELIVERED', async () => {
            const res = await request(app)
                .put(`/api/admin/orders/${orderId}/status`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ status: 'DELIVERED' });
            expect(res.statusCode).toEqual(200);
        });
    });

    describe('Step F: Rating & Reviews', () => {
        it('should post a review', async () => {
            const res = await request(app)
                .post('/api/reviews')
                .set('Authorization', `Bearer ${userToken}`)
                .send({
                    orderId: orderId,
                    rating: 5,
                    comment: 'Mazaa aa gaya!'
                });
            expect(res.statusCode).toEqual(201);
        });

        it('should get review stats', async () => {
            const res = await request(app)
                .get('/api/reviews/stats');
            expect(res.statusCode).toEqual(200);
            expect(res.body.totalReviews).toBeGreaterThanOrEqual(1);
            expect(Number(res.body.averageRating)).toBe(5);
        });
    });
});
