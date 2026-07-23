const Joi = require('joi');
const { info } = require('winston');
const { fields_files_schema } = require('../../../utils/image.validation.js');

// Existing schemas...

const create_factory_schema = Joi.object({
    name_en: Joi.string().min(2).max(100).required(),
    name_ar: Joi.string().min(2).max(100).required(),
    info_en: Joi.string().required(),
    info_ar: Joi.string().required(),

    address: Joi.string().min(5).max(255).required(),
    coordinates: Joi.string().required(),
    contact_email: Joi.string().email().required(),
    contact_phone: Joi.string()
    .pattern(/^01[0-9]{9}$/)
    .required(),
    industry_id: Joi.string().uuid().required(),
    web_url: Joi.string().uri().allow(null, ""),
    logo:fields_files_schema.max(1),
    banner:fields_files_schema.max(1),
    gallery:fields_files_schema.max(10)
});

const update_factory_schema = Joi.object({
    id: Joi.string().uuid().required(),
    name_en: Joi.string().min(2).max(100),
    name_ar: Joi.string().min(2).max(100),
    info_en: Joi.string(),
    info_ar: Joi.string(),
    address: Joi.string().min(5).max(255),
    coordinates: Joi.string()
        .pattern(/^-?\d{1,2}\.\d+,\s?-?\d{1,3}\.\d+$/)
        .messages({
            "string.pattern.base": "coordinates must be in format: lat,lng (example: 30.2992,31.7421)"
        }),
    contact_email: Joi.string().email(),
    contact_phone: Joi.string()
        .pattern(/^\+?[1-9]\d{7,14}$/)
        .messages({
            "string.pattern.base": "contact_phone must be a valid international phone number"
        }),
    industry_id: Joi.string().uuid(),
    web_url: Joi.string().uri().allow(null, ""),
    logo:fields_files_schema.max(1),
    banner:fields_files_schema.max(1),
    gallery:fields_files_schema.max(10)
}).min(1); // At least one field is required for update

const id_params_schema = Joi.object({
    id: Joi.string().uuid().required(),
});

const submit_legal_papers_schema = Joi.object({
    id: Joi.string().uuid().required(),
    papers: Joi.array().items(Joi.object({
        file_id: Joi.string().uuid().required(),
        title: Joi.string().max(255).allow(null, ''),
    })).min(1).required(),
});

const review_factory_schema = Joi.object({
    id: Joi.string().uuid().required(),
    action: Joi.string().valid('approve', 'reject').required(),
    reason: Joi.string().max(255).when('action', {
        is: 'reject',
        then: Joi.required(),
        otherwise: Joi.optional().allow(null, ''),
    }),
});

module.exports = {
    create_factory_schema,
    update_factory_schema,
    id_params_schema,
    submit_legal_papers_schema,
    review_factory_schema
};
