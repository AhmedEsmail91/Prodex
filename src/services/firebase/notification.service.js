const admin = require("../../../config/firebase");
const AppError = require("../../../utils/errors/AppError.js");

class FCM_service {

        async send_to_device({
            token,
            title,
            body,
            data = {},
            image = null
        }) {

            try {

                const message = {
                    token,

                    notification: {
                        title,
                        body,
                        ...(image && {
                            image
                        })
                    },

                    data: Object.keys(data).reduce((acc, key) => {
                        acc[key] = String(data[key]);
                        return acc;
                    }, {}),

                    android: {
                        priority: "high"
                    },

                    apns: {
                        payload: {
                            aps: {
                                sound: "default"
                            }
                        }
                    }
                };

                const response = await admin.messaging().send(message);

                return {
                    success: true,
                    response
                };

            } catch (error) {
                throw error;
                console.error(error);
                return null;
            }
        }
    
    async send_multicast({
        tokens = [],
        title,
        body,
        data = {},
        image = null
    }) {

        try {

            if (!tokens.length) {
                return;
            }

            const message = {
                tokens,

                notification: {
                    title,
                    body,
                    ...(image && {
                        image
                    })
                },

                data: Object.keys(data).reduce((acc, key) => {
                    acc[key] = String(data[key]);
                    return acc;
                }, {})
            };

            const response =
                await admin.messaging().sendEachForMulticast(message);

            return response;

        } catch (error) {

            console.error(error);

            throw error;
            return null;
        }
    }
}

module.exports = new FCM_service();