const Joi = require('joi');
exports.singleImageVal=Joi.object({
    fieldname: Joi.string().required(),
    originalname: Joi.string().required(),
    encoding: Joi.string().required(),
    mimetype: Joi.string().valid('image/jpeg', 'image/png','image/jpg'),
    size: Joi.number().max(10485760),
    destination: Joi.string().required(),
    filename: Joi.string().required(),
    path: Joi.string()
})