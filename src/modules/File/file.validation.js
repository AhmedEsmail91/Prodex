const Joi = require('joi');


const param_id_schema_val = Joi.object({
    file_id: Joi.string().uuid().required(),
});
const request_upload_schema = Joi.object({
    file_name: Joi.string().required(),
    folder: Joi.string().required(),
    mime_type: Joi.string().required(),
    size: Joi.number().required()
});

module.exports = {
    param_id_schema_val,
    request_upload_schema
};
