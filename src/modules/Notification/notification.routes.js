notificationRouter=require('express').Router();
const notificationController = require('./notification.controller');
const validation = require('../../middlewares/validation');
// const { register_fcm_schema} = require('./notification.validation');
const { Auth } = require('../../middlewares/auth.js');
notificationRouter.use(Auth.Authenticate);
notificationRouter.post('/register',notificationController.register_device_token);
notificationRouter.post('/send_notifications',notificationController.send_notifications);
notificationRouter.get('/get_notifications',notificationController.get_notifications);
notificationRouter.get('/get_fcm_tokens_by_industry/:industry_id',notificationController.get_fcm_tokens_by_industry);
notificationRouter.patch('/mark_as_read/:notification_id',notificationController.mark_as_read);
notificationRouter.post('/broadcast',notificationController.broadcast_notification);

module.exports=notificationRouter;