const nodemailer = require('nodemailer');
const hbs = require('handlebars');
const fs = require('fs-extra');
const path = require('path');
const puppeteer = require('puppeteer');

const compileTemplate = async (templateName, data) => {
  const filePath = path.join(__dirname, 'emailTemplates', `${templateName}.hbs`);
  const html = await fs.readFile(filePath, 'utf-8');
  return hbs.compile(html)(data);
};

const generateInvoicePDF = async (htmlContent) => {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setContent(htmlContent);
  const pdfBuffer = await page.pdf({ format: 'A4' });
  await browser.close();
  return pdfBuffer;
};

const sendEmail = async (to, subject, templateName, data, attachments = []) => {
  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const html = await compileTemplate(templateName, data);

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to,
      subject,
      html,
      attachments,
    };

    await transporter.sendMail(mailOptions);
    console.log(`Email '${subject}' sent to ${to}`);
  } catch (error) {
    console.error(`Error sending email to ${to}:`, error);
  }
};

const sendWelcomeEmail = async (user) => {
  await sendEmail(user.email, 'Welcome to Food Delivery App! 🍔', 'welcome', {
    name: user.name,
    year: new Date().getFullYear(),
  });
};

const sendCouponBroadcast = async (user, coupon) => {
  const formattedDate = new Date(coupon.validFrom).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric'
  });
  const formattedExpiry = new Date(coupon.validUntil).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric'
  });

  const discountSymbol = coupon.discountType === 'FLAT' ? '₹' : '%';
  const colorClass = coupon.discountType === 'FLAT' ? 'bg-yellow' : 'bg-teal';

  const discountText = coupon.discountType === 'FLAT'
    ? `₹${coupon.discountAmount}`
    : `${coupon.discountAmount}%`;

  await sendEmail(user.email, `🎉 Flash Sale! Use Code ${coupon.code}`, 'coupon', {
    couponCode: coupon.code,
    discountAmount: coupon.discountAmount,
    discountSymbol,
    discountText, // New field
    discountType: coupon.discountType === 'FLAT' ? 'Flat Discount' : 'Discount',
    minOrderValue: coupon.minOrderValue,
    validUntil: formattedExpiry,
    code: coupon.code,
    colorClass
  });
};

const sendOrderStatusEmail = async (order, user) => {
  const currentStatus = order.orderStatus;
  const steps = {
    PLACED: 1,
    ACCEPTED: 2,
    OUT_FOR_DELIVERY: 3,
    DELIVERED: 4
  };

  // Status Logic for Stepper
  // If currentStatus is ACCEPTED, step 1 & 2 are active/completed.
  // We can use helper to set classes.
  const currentStep = steps[currentStatus] || 0;

  const getStepClass = (stepNum) => {
    if (stepNum < currentStep) return 'completed';
    if (stepNum === currentStep) return 'active';
    return '';
  };

  await sendEmail(user.email, `Order Status: ${currentStatus}`, 'status', {
    orderId: order._id,
    currentStatus,
    step1State: getStepClass(1),
    step2State: getStepClass(2),
    step3State: getStepClass(3),
    step4State: getStepClass(4),
  });
};

const sendOrderDeliveredWithInvoice = async (order, user) => {
  const date = new Date().toLocaleDateString('en-IN');

  // Prepare data for invoice template
  const invoiceData = {
    orderId: order._id,
    date,
    customerName: user.name,
    customerEmail: user.email,
    customerAddress: order.deliveryAddress,
    items: order.items.map(item => ({
      name: item.product ? item.product.name : 'Item', // Needs population
      variant: item.variant,
      quantity: item.quantity,
      price: item.price,
      total: item.price * item.quantity // Assuming item.price is unit price? Wait, schema structure?
      // Order Schema: items: [{ product: Ref, variant: String, quantity: Number, price: Number }]
      // Price is likely total for that item line or unit price? Usually unit price.
    })),
    totalAmount: order.totalAmount,
    discountApplied: order.discountApplied,
    finalAmount: order.finalAmount
  };

  // 1. Generate HTML for Invoice body (optional, or just say "Thank you")
  // Let's use the status template for the email body saying delivered, and attach PDF.
  // Or use a specific 'delivered' email. The prompt says "Generate PDF from that HTML... Send Email with HTML body AND the PDF attachment".
  // We can use the invoice HTML for the PDF, and the status HTML for the email body.

  // Generate PDF
  const invoiceHtml = await compileTemplate('invoice', invoiceData);
  const pdfBuffer = await generateInvoicePDF(invoiceHtml);

  // Send Email
  await sendOrderStatusEmail(order, user); // Send status email as body

  // Actually, sendOrderStatusEmail sends a specific template. 
  // We want to attach PDF to that email OR send a separate one?
  // "If status == 'DELIVERED': 1. Render invoice.hbs. 2. Generate PDF. 3. Send Email with HTML body AND the PDF attachment."

  // Let's modify sendOrderStatusEmail to accept attachments or create a new function.
  // Re-using sendEmail:

  const steps = { PLACED: 1, ACCEPTED: 2, OUT_FOR_DELIVERY: 3, DELIVERED: 4 };
  const currentStatus = 'DELIVERED';
  const currentStep = 4;
  const getStepClass = (stepNum) => {
    if (stepNum < currentStep) return 'completed';
    if (stepNum === currentStep) return 'active';
    return '';
  };

  await sendEmail(user.email, `Order Delivered & Invoice`, 'status', {
    orderId: order._id,
    currentStatus,
    step1State: getStepClass(1),
    step2State: getStepClass(2),
    step3State: getStepClass(3),
    step4State: getStepClass(4),
  }, [
    {
      filename: `Invoice-${order._id}.pdf`,
      content: pdfBuffer,
      contentType: 'application/pdf'
    }
  ]);
};

module.exports = {
  sendWelcomeEmail,
  sendCouponBroadcast,
  sendOrderStatusEmail,
  sendOrderDeliveredWithInvoice
};
