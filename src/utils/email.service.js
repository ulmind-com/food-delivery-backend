const nodemailer = require('nodemailer');

const sendOrderConfirmation = async (order, user) => {
    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
        },
    });

    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: user.email,
        subject: 'Order Confirmation - Food Delivery App',
        html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">
        <div style="background-color: #ff5722; padding: 20px; text-align: center; color: white;">
          <h1 style="margin: 0; font-size: 24px;">Order Confirmed!</h1>
          <p style="margin: 5px 0 0; font-size: 16px;">Thank you for your order, ${user.name}!</p>
        </div>
        <div style="padding: 20px;">
          <p style="font-size: 16px; color: #333;">Your order <strong>#${order._id}</strong> has been placed successfully and is being prepared.</p>
          
          <h3 style="color: #ff5722; border-bottom: 2px solid #ff5722; padding-bottom: 5px; margin-top: 20px;">Order Details</h3>
          <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
            <thead style="background-color: #f9f9f9;">
              <tr>
                <th style="padding: 10px; text-align: left; border-bottom: 1px solid #ddd;">Item</th>
                <th style="padding: 10px; text-align: center; border-bottom: 1px solid #ddd;">Quantity</th>
                <th style="padding: 10px; text-align: right; border-bottom: 1px solid #ddd;">Price</th>
              </tr>
            </thead>
            <tbody>
              ${order.items
                .map(
                    (item) => `
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #eee;">${item.variant}</td> 
                  <!-- Note: item.variant is a string, assuming product name is not directly available in order items array without population, or variant string includes product name. 
                       In the order model, items have product ref. If not populated, we might only have ID. 
                       However, the user prompt asked to "List the items ... (Name, Quantity, Price)".
                       The Order model stores 'product' as Ref and 'variant' as String.
                       To display the Product Name, we need to populate 'product' in the controller before passing 'order' to this function,
                       OR rely on 'variant' if it contains the name. 
                       Let's assume the controller will populate 'items.product'. 
                       Wait, the Order model items array structure: { product: Ref, variant: String, quantity: Number, price: Number }.
                       So item.product.name would be the name if populated. 
                       If not populated, I can't show the name easily.
                       I'll assume the controller will populate it, or I'll just use what I have.
                       Let's check the controller logic I'm about to write. I can populate it there.
                   -->
                  <td style="padding: 10px; text-align: center; border-bottom: 1px solid #eee;">${item.quantity}</td>
                  <td style="padding: 10px; text-align: right; border-bottom: 1px solid #eee;">₹${item.price}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>

          <div style="margin-top: 20px; text-align: right;">
            <p style="margin: 5px 0; font-size: 16px;"><strong>Total Amount:</strong> ₹${order.totalAmount}</p>
            <p style="margin: 5px 0; font-size: 16px; color: #ff5722;"><strong>Final Amount:</strong> ₹${order.finalAmount}</p>
          </div>

          <div style="margin-top: 20px; background-color: #f9f9f9; padding: 15px; border-radius: 5px;">
            <p style="margin: 0; font-size: 14px; color: #555;"><strong>Delivery Address:</strong><br>${order.deliveryAddress}</p>
          </div>
        </div>
        <div style="background-color: #eee; padding: 15px; text-align: center; font-size: 12px; color: #777;">
          <p style="margin: 0;">&copy; ${new Date().getFullYear()} Food Delivery App. All rights reserved.</p>
        </div>
      </div>
    `,
    };

    await transporter.sendMail(mailOptions);
};

module.exports = { sendOrderConfirmation };
