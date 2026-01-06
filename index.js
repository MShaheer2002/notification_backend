const express = require('express');
const admin = require('firebase-admin');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

// Initialize Firebase Admin SDK
try {
    const serviceAccount = require(process.env.GOOGLE_APPLICATION_CREDENTIALS || './service-account.json');
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
    console.log('Firebase Admin SDK initialized successfully');
} catch (error) {
    console.error('ERROR: Failed to initialize Firebase Admin SDK.');
    console.error('Make sure you have downloaded your service-account.json from Firebase Console.');
    console.error('Place it in the root directory or set GOOGLE_APPLICATION_CREDENTIALS environment variable.');
    console.error('Error details:', error.message);
    // We don't exit here so the user can see the error, but the /send-notification endpoint will fail.
}

// Main Notification Endpoint (Production-Grade by default)
app.post('/send-notification', async (req, res) => {
    const { token, title, body, data } = req.body;

    if (!token || !title || !body) {
        return res.status(400).json({ error: 'Missing token, title, or body' });
    }

    const message = {
        notification: {
            title: title,
            body: body,
        },
        data: data || {}, // Put your complex objects here
        android: {
            priority: 'high',
            notification: {
                sound: 'default',
                priority: 'high',
            },
        },
        apns: {
            payload: {
                aps: {
                    alert: {
                        title: title,
                        body: body,
                    },
                    sound: 'default',
                    badge: 1,
                    'content-available': 1, // Crucial for background tasks/data
                },
            },
            headers: {
                'apns-priority': '10', // 10 is immediate delivery
            },
        },
        token: token,
    };

    try {
        const response = await admin.messaging().send(message);
        console.log('Successfully sent message:', response);
        res.status(200).json({ success: true, messageId: response });
    } catch (error) {
        console.error('Error sending message:', error);
        res.status(500).json({ error: 'Failed to send notification', details: error.message });
    }
});

// Alias for compatibility
app.post('/send-notification-production', (req, res) => {
    // Redirect or just call the same logic
    res.redirect(307, '/send-notification');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
