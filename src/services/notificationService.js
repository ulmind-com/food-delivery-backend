const axios = require('axios');

const ONESIGNAL_APP_ID = process.env.ONESIGNAL_APP_ID;
const ONESIGNAL_REST_API_KEY = process.env.ONESIGNAL_REST_API_KEY;

/**
 * Helper to send push notification via OneSignal API
 */
const sendPushNotification = async (targetUserIds, header, message, data, options = {}) => {
  if (!ONESIGNAL_APP_ID || !ONESIGNAL_REST_API_KEY) {
    console.warn("OneSignal credentials missing, skipping push notification.");
    return;
  }

  // Filter out invalid targets
  const validTargets = targetUserIds.filter(id => id);
  if (validTargets.length === 0) return;

  const payload = {
    app_id: ONESIGNAL_APP_ID,
    target_channel: "push",
    include_aliases: {
      external_id: validTargets.map(id => String(id))
    },
    headings: { en: header },
    contents: { en: message },
    data: data || {},
    ...options
  };

  try {
    const response = await axios.post('https://onesignal.com/api/v1/notifications', payload, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${ONESIGNAL_REST_API_KEY}`
      }
    });
    console.log(`Push notification sent to ${validTargets.length} users:`, response.data);
    return response.data;
  } catch (err) {
    console.error("OneSignal Error:", err.response ? err.response.data : err.message);
  }
};

/**
 * Specialized Notification Senders
 */
const sendAdminOrderNotification = async (adminIds, orderId) => {
  return await sendPushNotification(
    adminIds,
    "New Order Received!",
    `Order #${String(orderId).slice(-6)} has been placed. Please accept it ASAP.`,
    { orderId, type: 'NEW_ORDER' },
    {
      // Custom Sound logic for Android & iOS
      android_channel_id: "admin_alerts_channel", // (Optional, can be setup in dashboard)
      android_sound: "admin_loud",
      ios_sound: "admin_loud.wav"
    }
  );
};

const sendOrderStatusNotification = async (userId, status, orderId) => {
  const statusMessages = {
    'ACCEPTED': 'Your order has been confirmed by the restaurant!',
    'PREPARING': 'Your food is being prepared.',
    'OUT_FOR_DELIVERY': 'Your order is out for delivery!',
    'DELIVERED': 'Your order has been delivered. Enjoy!',
    'CANCELLED': 'Your order was cancelled.'
  };
  
  const msg = statusMessages[status] || `Your order status changed to ${status}`;
  
  return await sendPushNotification(
    [userId],
    "Order Update",
    msg,
    { orderId, type: 'ORDER_UPDATE' },
    {
      android_sound: "order_update",
      ios_sound: "order_update.wav"
    }
  );
};

const sendChatNotification = async (targetUserIds, senderName, messageText) => {
  const targets = Array.isArray(targetUserIds) ? targetUserIds : [targetUserIds];
  return await sendPushNotification(
    targets,
    `New Message from ${senderName}`,
    messageText,
    { type: 'CHAT_MESSAGE' },
    {
      android_sound: "chat_alert",
      ios_sound: "chat_alert.wav"
    }
  );
};

module.exports = {
  sendPushNotification,
  sendAdminOrderNotification,
  sendOrderStatusNotification,
  sendChatNotification
};
