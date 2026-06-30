const Joi = require('joi');

// Existing schemas...

const create_product_schema_val = Joi.object({
    title_en: Joi.string().min(2).max(100).required(),
    title_ar: Joi.string().min(2).max(100).required(),
    description_en: Joi.string().min(10).max(200),
    description_ar: Joi.string().min(10).max(200),
    category_id: Joi.string().uuid().required(),
    moq: Joi.number().integer().positive().required(),
    production_capacity: Joi.number().integer().positive().required(),
    lead_time_in_days: Joi.number().integer().positive().required(),
    images_ids: Joi.array().items(Joi.string().uuid())
});

const update_product_schema_val = Joi.object({
    id: Joi.string().uuid().required(),
    title_en: Joi.string().min(2).max(100),
    title_ar: Joi.string().min(2).max(100),
    description_en: Joi.string().min(10).max(200),
    description_ar: Joi.string().min(10).max(200),
    category_id: Joi.string().uuid(),
    moq: Joi.number().integer().positive(),
    production_capacity: Joi.number().integer().positive(),
    lead_time_in_days: Joi.number().integer().positive(),
    images_ids: Joi.array().items(Joi.string().uuid())
}).min(1); // At least one field is required for update

const param_id_schema_val = Joi.object({
    id: Joi.string().uuid().required(),
    category_id: Joi.string().uuid().optional(),
});
const provided_product_id=Joi.object({
    product_id:Joi.string().uuid().required()
});
module.exports = {
    create_product_schema_val,
    update_product_schema_val,
    param_id_schema_val,
    provided_product_id
};
