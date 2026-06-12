const Joi = require('joi');

const create_tender_schema = Joi.object({
    title: Joi.string().min(2).max(100).required(),
    description: Joi.string().max(200).required(),
    quantity: Joi.number().positive().required(),
    category_id: Joi.string().uuid().required(),
    detailed_requirements: Joi.string().max(200),
    deadline: Joi.date().required(),
    e_d_t: Joi.date().required(),
    budget: Joi.number().positive().required(),
    attachments: Joi.array().items(Joi.object({
        fieldname: Joi.string().required(),
        originalname: Joi.string().required(),
        encoding: Joi.string().required(),
        mimetype: Joi.string().required(),
        buffer: Joi.binary().required(),
        size: Joi.number().required()
    })).required(), // Assuming attachments are sent as an array of file paths or URLs
    status: Joi.string().valid('active', 'draft').required()
});


const update_tender_schema = Joi.object({
    id: Joi.string().uuid().required(),
    title: Joi.string().min(2).max(100),
    description: Joi.string().max(200),
    quantity: Joi.number().positive(),
    category_id: Joi.string().uuid(),
    detailed_requirements: Joi.string().max(200),
    deadline: Joi.date(),
    e_d_t: Joi.date(),
    budget: Joi.number().positive(),
    status: Joi.string().valid('published', 'draft')
}).min(1); // At least one field is required for update

const param_id_schema_val = Joi.object({
    id: Joi.string().uuid().required(),
    forced:Joi.boolean().optional()
});
module.exports = {
    create_tender_schema,
    update_tender_schema,
    param_id_schema_val,
};
