const Joi = require('joi');

// Existing schemas...

const createIndustrySchemaVal = Joi.object({
    username: Joi.string().min(2).max(20).required(),
    email: Joi.string().email().required(),
    role_id: Joi.string().uuid().required(),
    password: Joi.string().pattern(/^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$/).required(),
    rePassword: Joi.valid(Joi.ref('password')).required()
});

const updateIndustrySchemaVal = Joi.object({
    username: Joi.string().min(2).max(20),
    email: Joi.string().email(),
    role_id: Joi.string().uuid(),
    password: Joi.string().pattern(/^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$/),
}).min(1); // At least one field is required for update

const paramIdSchemaVal = Joi.object({
    id: Joi.string().uuid().required(), 
});

module.exports = {
    createIndustrySchemaVal,
    updateIndustrySchemaVal,
    paramIdSchemaVal,
};
