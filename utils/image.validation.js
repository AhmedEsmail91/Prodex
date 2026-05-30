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
exports.fields_files_schema=Joi.array().items(Joi.object({
    fieldname: Joi.string().required(),
    originalname: Joi.string().required(),
    encoding: Joi.string().required(),
    mimetype: Joi.string().valid('image/jpeg', 'image/png', 'image/gif').required(),
    buffer: Joi.binary().required(),
    size: Joi.number().max(5 * 1024 * 1024).required() // Max 5MB
}))