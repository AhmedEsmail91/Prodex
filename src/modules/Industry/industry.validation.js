const Joi = require('joi');
// Existing schemas...

const createIndustrySchemaVal = Joi.object({
    name_en: Joi.string().min(2).max(50).required(),
    name_ar: Joi.string().min(2).max(50).required(),
    description_en: Joi.string().max(255),
    description_ar: Joi.string().max(255),
    image_id: Joi.string().uuid().required(),
});

const updateIndustrySchemaVal = Joi.object({
    name_en: Joi.string().min(2).max(50),
    name_ar: Joi.string().min(2).max(50),
    description_en: Joi.string().max(255),
    description_ar: Joi.string().max(255),
    image_id: Joi.string().uuid(),
}).min(1); // At least one field is required for update

const param_id_schema_val = Joi.object({
    id: Joi.string().uuid().required(), 
});

module.exports = {
    createIndustrySchemaVal,
    updateIndustrySchemaVal,
    param_id_schema_val,
};
