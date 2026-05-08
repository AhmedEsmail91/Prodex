const Joi = require('joi');
// Existing schemas...

const createIndustrySchemaVal = Joi.object({
    name_en: Joi.string().min(2).max(50).required(),
    name_ar: Joi.string().min(2).max(50).required(),
    description_en: Joi.string().max(255),
    description_ar: Joi.string().max(255),
    image: Joi.array().items(Joi.object({
        fieldname: Joi.string().required(),
        originalname: Joi.string().required(),
        encoding: Joi.string().required(),
        mimetype: Joi.string().required(),
        buffer: Joi.binary().required(),
        size: Joi.number().required()
    })).max(1).optional() // Expecting an array of files, but only one file for the image
});

const updateIndustrySchemaVal = Joi.object({
    name_en: Joi.string().min(2).max(50),
    name_ar: Joi.string().min(2).max(50),
    description_en: Joi.string().max(255),
    description_ar: Joi.string().max(255),
    image: Joi.array().items(Joi.object({
        fieldname: Joi.string().required(),
        originalname: Joi.string().required(),
        encoding: Joi.string().required(),
        mimetype: Joi.string().required(),
        buffer: Joi.binary().required(),
        size: Joi.number().required()
    })).max(1).optional()
}).min(1); // At least one field is required for update

const param_id_schema_val = Joi.object({
    id: Joi.string().uuid().required(), 
});

module.exports = {
    createIndustrySchemaVal,
    updateIndustrySchemaVal,
    param_id_schema_val,
};
