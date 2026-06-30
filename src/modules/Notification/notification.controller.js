const {
  catchError
} = require("../../../utils/errors/catchError.js")
const { Notification,User,AccessTokens,UserFCMTokens,Company,Factory     } = require('./../../../database/models');
const FCM_service = require('../../services/firebase/notification.service');
const { Op } = require("sequelize");
// Notification Prototype:
// user_id: DataTypes.UUID,
// type_id: DataTypes.UUID,
// title_en: DataTypes.STRING,
// title_ar: DataTypes.STRING,
// body_en: DataTypes.STRING,
// body_ar: DataTypes.STRING,

// data: DataTypes.JSON, //Optional extra payload (e.g., link to tender or chat)
// is_read: DataTypes.BOOLEAN,
// deletedAt: DataTypes.DATE // For soft deletes

// NotificationType Prototype:
// name_en: DataTypes.STRING,
// name_ar: DataTypes.STRING,
// description_en: DataTypes.STRING,
// description_ar: DataTypes.STRING,
// notes: DataTypes.STRING,

const register_device_token = catchError(async (req, res) => {
    const { fcm_token } = req.body;
    const {user_id} = req.auth;
    
    const userData = await User.findByPk(user_id, {
        include: [{
            model: AccessTokens,
            as: 'sessions',
            where: { device_id: req.device.device_id, platform: req.device.platform },
        }]
    });
    const {sid}=req.auth
    const current_access_token = await AccessTokens.findOne({ where: { sid, user_id } });
    const [existingToken, created] = await UserFCMTokens.findOrCreate({
        where: { token: fcm_token, access_token_id: current_access_token.id },
        defaults: { user_id, token: fcm_token, access_token_id: current_access_token.id }
    });
    console.log("Existing token:", existingToken);
    if (!created && existingToken.user_id !== user_id) {
        existingToken.user_id = user_id;
        await existingToken.save();
    }

    res.json({ message: 'Device token registered successfully' });
});
// get users in specific industry and send notification to them

const get_fcm_tokens_by_industry = catchError(async (req, res, next) => {
    const { industry_id, company, factory } = req.params;

    const userIncludes = [];

    if (company) {
        userIncludes.push({
            model: Company,
            as: 'company',
            where: { industry_id },
            required: true
        });
    }

    if (factory) {
        userIncludes.push({
            model: Factory,
            as: 'factory',
            where: { industry_id },
            required: true
        });
    }

    const tokens = await UserFCMTokens.findAll({
        attributes: ['token'],
        where: {
            token: {
                [Op.ne]: null
            }
        },
        include: [{
            model: User,
            as: 'user',
            required: true,
            include: userIncludes
        }]
    });

    res.json({ tokens: tokens.map(token => token.token) });
});
const broadcast_notification = catchError(async (req,res,next) => {
    // preferred_language
    const {title_en, title_ar, body_en, body_ar} = req.body;
    const tokens=await UserFCMTokens.findAll({where:{token:{[Op.ne]:null}}});
    const results=await FCM_service.send_multicast({
        tokens:tokens.map(token=>token.token),
        title:req.body.title,
        body:req.body.body,
        data:{
            url: 'http://localhost:3000/api/tender'
        }
    });
    res.json({ message: 'Broadcast notification sent successfully', results });
});
const send_notifications=catchError(async (req, res) => {
    // user_id is an array of user ids to send the notification to
    const { user_id, type_id, title_en, title_ar, body_en, body_ar, data } = req.body;
    const fcmService = new FCM_service();
    const tokens = await User.findAll({
        where: { id: user_id  },
        attributes: ['token'],
        include: [
            {
                model: UserFCMTokens,
                attributes: ['token'],
                where: { token: { [Op.ne]: null } },
                required: true // Ensure only users with valid tokens are included
            }
        ],
    });
    const notification = await Notification.create({
        user_id,
        type_id,
        title_en,
        title_ar,
        body_en,
        body_ar,
        data
    });
    
    res.json({ message: 'Notifications sent successfully', notification });
});
const get_notifications = catchError(async (req, res) => {
    const user_id = req.user.id;
    const notifications = await Notification.findAll({
        where: { user_id },
        order: [['createdAt', 'DESC']]
    });
    res.json(notifications);
});
const mark_as_read = catchError(async (req, res) => {
    const user_id = req.user.id;
    const { notification_id } = req.params;
    const notification = await Notification.findOne({ where: { id: notification_id, user_id } }); 
    if (!notification) {
        return res.status(404).json({ message: 'Notification not found' });
    }
    notification.is_read = true;
    await notification.save();
    res.json({ message: 'Notification marked as read' });
});

module.exports = {
    register_device_token,
    send_notifications,
    get_notifications,
    mark_as_read,
    get_fcm_tokens_by_industry,
    broadcast_notification
};