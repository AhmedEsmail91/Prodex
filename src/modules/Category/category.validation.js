const Joi = require('joi');

const create_category_schema_val = Joi.object({
    name_en: Joi.string().min(2).max(50).required(),
    name_ar: Joi.string().min(2).max(50).required(),
    description_en: Joi.string().max(500),
    description_ar: Joi.string().max(500),
    industry_id: Joi.string().uuid(),
    parent_id: Joi.string().uuid(),
    image: Joi.array().items(Joi.object({
        fieldname: Joi.string().required(),
        originalname: Joi.string().required(),
        encoding: Joi.string().required(),
        mimetype: Joi.string().required(),
        buffer: Joi.binary().required(),
        size: Joi.number().required()
    })).max(1).required() // Assuming image is handled separately (e.g., via multer)
}).xor('industry_id', 'parent_id');


const update_category_schema_val = Joi.object({
    id: Joi.string().uuid().required(),
    name_en: Joi.string().min(2).max(50),
    name_ar: Joi.string().min(2).max(50),

    description_en: Joi.string().max(500),
    description_ar: Joi.string().max(500),

    industry_id: Joi.string().uuid(),
    parent_id: Joi.string().uuid(),
    image: Joi.array().items(Joi.object({
        fieldname: Joi.string().required(),
        originalname: Joi.string().required(),
        encoding: Joi.string().required(),
        mimetype: Joi.string().required(),
        buffer: Joi.binary().required(),
        size: Joi.number().required()
    })).max(1) // Image is optional for updates
}).external((value) => {
    const hasIndustryId = value.industry_id !== undefined;
    const hasParentId = value.parent_id !== undefined;

    if (hasIndustryId && hasParentId) {
        throw new Error(
            "Cannot update both industry_id and parent_id at the same time."
        );
    }
});


const param_id_schema_val = Joi.object({
    id: Joi.string().uuid().required(),
});

const delete_category_schema_val = Joi.object({
    id: Joi.string().uuid().required(),
    forced: Joi.boolean().default(false)
});

module.exports = {
    create_category_schema_val,
    update_category_schema_val,
    param_id_schema_val,
    delete_category_schema_val
};
