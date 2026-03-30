const axios = require('axios');
const User = require('../models/User');

class PushService {
    async sendPushNotification(userId, title, body, data = {}) {
        try {
            const user = await User.findById(userId);
            if (!user || !user.expoPushToken) {
                console.log(`[PUSH] Skipping: No token for user ${userId}`);
                return;
            }

            console.log(`[PUSH] Sending to ${user.name} (${user.expoPushToken}): ${title}`);

            const message = {
                to: user.expoPushToken,
                sound: 'default',
                title: title,
                body: body,
                data: data,
            };

            const response = await axios.post('https://exp.host/--/api/v2/push/send', message, {
                headers: {
                    'Accept': 'application/json',
                    'Accept-encoding': 'gzip, deflate',
                    'Content-Type': 'application/json',
                },
            });

            console.log(`[PUSH] Response:`, response.data);
            return response.data;
        } catch (error) {
            console.error('[PUSH] Error sending notification:', error.message);
            if (error.response) {
                console.error('[PUSH] Error details:', error.response.data);
            }
        }
    }
}

module.exports = new PushService();
