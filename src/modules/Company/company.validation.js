const Joi = require('joi');
const {singleImageVal}=require('../../../utils/image.validation');
// Existing schemas...

const createCompanySchemaVal = Joi.object({
    f_name: Joi.string().min(2).max(20).required(),
    l_name: Joi.string().min(2).max(20).required(),
    email: Joi.string().email().required(),
    phone: Joi.string().pattern(/^01[0125][0-9]{8}$/).required(), // Egyptian mobile number pattern ex: 01012345678
    role: Joi.string().required().valid('company', 'factory'),
    industry_id: Joi.string().uuid().required(),
    company_size: Joi.string().required(),
    country: Joi.string().required(),
    coordinates: Joi.string().pattern(/^\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*$/).required(),
    password: Joi.string().pattern(/^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$/).required(),
    logo: singleImageVal // This will be handled by multer, so allow multer file metadata fields
});

const updateCompanySchemaVal = Joi.object({
    company_name: Joi.string().min(2).max(100),
    email: Joi.string().email(),
    industry_id: Joi.string().uuid(),
    company_size: Joi.string().valid('small', 'medium', 'large'),
    contact_email: Joi.string().email(),
    contact_phone: Joi.string().pattern(/^[0-9\-\+\(\)\s]+$/),
    coordinates: Joi.string()
}).min(1); // At least one field is required for update

const param_id_schema_val = Joi.object({
    id: Joi.string().uuid().required(),
});

module.exports = {
    createCompanySchemaVal,
    updateCompanySchemaVal,
    param_id_schema_val,
};
