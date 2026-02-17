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

const generateOrderInvoicePDF = async (order, user) => {
  const date = new Date().toLocaleDateString('en-IN');
  const invoiceData = {
    orderId: order.customId || order._id,
    date,
    customerName: user.name,
    customerEmail: user.email,
    customerMobile: user.mobile,
    customerAddress: typeof order.deliveryAddress === 'object' ? order.deliveryAddress : { addressLine1: order.deliveryAddress },
    items: order.items.map(item => ({
      name: item.product ? item.product.name : 'Item',
      variant: item.variant,
      quantity: item.quantity,
      price: item.price,
      total: item.price * item.quantity
    })),
    totalAmount: order.totalAmount,
    discountApplied: order.discountApplied,
    finalAmount: order.finalAmount,
    paymentStatus: order.paymentStatus
  };

  const invoiceHtml = await compileTemplate('invoice', invoiceData);
  return await generateInvoicePDF(invoiceHtml);
};

const sendOrderDeliveredWithInvoice = async (order, user, existingPdfBuffer = null) => {
  let pdfBuffer = existingPdfBuffer;
  if (!pdfBuffer) {
    pdfBuffer = await generateOrderInvoicePDF(order, user);
  }

  const currentStatus = 'DELIVERED';
  const steps = { PLACED: 1, ACCEPTED: 2, OUT_FOR_DELIVERY: 3, DELIVERED: 4 };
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
      filename: `Invoice-${order.customId || order._id}.pdf`,
      content: pdfBuffer,
      contentType: 'application/pdf'
    }
  ]);
};

const sendOrderCancelledEmail = async (order, user, reason = 'Administrative Action') => {
  await sendEmail(user.email, `Order Cancelled: ${order.customId || order._id}`, 'cancelled', {
    orderId: order.customId || order._id,
    reason,
    name: user.name
  });
};

module.exports = {
  sendWelcomeEmail,
  sendCouponBroadcast,
  sendOrderStatusEmail,
  sendOrderDeliveredWithInvoice,
  sendOrderCancelledEmail,
  generateOrderInvoicePDF
};
