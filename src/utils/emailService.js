const nodemailer = require('nodemailer');

const sendOrderConfirmation = async (email, order) => {
    try {
        // Create a transporter using Ethereal (for testing)
        // In production, use a real SMTP service like SendGrid, Mailgun, or Gmail
        const testAccount = await nodemailer.createTestAccount();

        const transporter = nodemailer.createTransport({
            host: 'smtp.ethereal.email',
            port: 587,
            secure: false, // true for 465, false for other ports
            auth: {
                user: testAccount.user,
                pass: testAccount.pass,
            },
        });

        const output = `
      <h3>Thank you for your order!</h3>
      <p>Your order has been placed successfully.</p>
      <h3>Order Details</h3>
      <ul>
        <li>Order ID: ${order._id}</li>
        <li>Total Amount: ₹${order.finalAmount}</li>
        <li>Payment Method: ${order.paymentMethod}</li>
      </ul>
      <h3>Items</h3>
      <ul>
        ${order.items
                .map(
                    (item) =>
                        `<li>${item.variant} - Quantity: ${item.quantity} - Price: ₹${item.price}</li>`
                )
                .join('')}
      </ul>
      <p>We are preparing your food!</p>
    `;

        // Send mail with defined transport object
        const info = await transporter.sendMail({
            from: '"Food Delivery App" <no-reply@fooddelivery.com>', // sender address
            to: email, // list of receivers
            subject: 'Order Confirmation', // Subject line
            text: `Your order ${order._id} has been placed.`, // plain text body
            html: output, // html body
        });

        console.log('Message sent: %s', info.messageId);
        console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
    } catch (error) {
        console.error('Error sending email:', error);
    }
};

module.exports = { sendOrderConfirmation };
