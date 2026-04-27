// backend/middleware/validate.js
const Joi = require('joi');

// Validation middleware factory
const validate = (schema) => (req, res, next) => {
  const { error } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
  if (error) {
    return res.status(400).json({
      error: 'Validation failed',
      details: error.details.map(d => ({
        field: d.path.join('.'),
        message: d.message.replace(/["']/g, '')
      }))
    });
  }
  next();
};

// Auth schemas
const registerSchema = Joi.object({
  business_name: Joi.string().min(2).max(100).required().messages({
    'string.base': 'Business name must be text',
    'string.min': 'Business name must be at least 2 characters',
    'string.max': 'Business name must be less than 100 characters',
    'any.required': 'Business name is required'
  }),
  email: Joi.string().email().required().messages({
    'string.email': 'Invalid email format',
    'any.required': 'Email is required'
  }),
  password: Joi.string().min(6).max(50).required().messages({
    'string.min': 'Password must be at least 6 characters',
    'any.required': 'Password is required'
  }),
  plan: Joi.string().valid('starter', 'basic', 'premium').default('starter'),
  whatsapp_number: Joi.string().pattern(/^[0-9]{10,15}$/).required().messages({
    'string.pattern.base': 'WhatsApp number must be 10-15 digits (no spaces or special chars)'
  })
});

const loginSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Invalid email format',
    'any.required': 'Email is required'
  }),
  password: Joi.string().required().messages({
    'any.required': 'Password is required'
  })
});

// Contact schemas
const contactSchema = Joi.object({
  name: Joi.string().max(100).allow('', null).default(''),
  phone_number: Joi.string().pattern(/^[0-9]{10,15}$/).required().messages({
    'string.pattern.base': 'Phone number must be 10-15 digits (no spaces or special chars)'
  })
});

const bulkContactsSchema = Joi.object({
  contacts: Joi.array().items(
    Joi.object({
      name: Joi.string().max(100).allow('', null).default(''),
      phone_number: Joi.string().pattern(/^[0-9]{10,15}$/).required()
    })
  ).min(1).max(1000).required().messages({
    'array.min': 'Contacts array cannot be empty',
    'array.max': 'Maximum 1000 contacts per bulk import'
  })
});

// Message schema
const messageSchema = Joi.object({
  message: Joi.string().min(1).max(1000).required().messages({
    'string.min': 'Message cannot be empty',
    'string.max': 'Message must be less than 1000 characters'
  })
});

// Admin activate client schema
const activateClientSchema = Joi.object({
  phone_number_id: Joi.string().required().messages({
    'any.required': 'phone_number_id is required'
  }),
  access_token: Joi.string().required().messages({
    'any.required': 'access_token is required'
  }),
  whatsapp_number: Joi.string().pattern(/^[0-9]{10,15}$/).required().messages({
    'string.pattern.base': 'WhatsApp number must be 10-15 digits'
  })
});

// Admin update client credential schema (partial updates allowed)
const updateClientCredentialsSchema = Joi.object({
  phone_number_id: Joi.string().min(1).optional(),
  access_token: Joi.string().min(1).optional(),
  whatsapp_number: Joi.string().pattern(/^[0-9]{10,15}$/).optional().messages({
    'string.pattern.base': 'WhatsApp number must be 10-15 digits'
  })
}).or('phone_number_id', 'access_token', 'whatsapp_number').messages({
  'object.missing': 'Provide at least one field to update'
});

module.exports = {
  validate,
  registerSchema,
  loginSchema,
  contactSchema,
  bulkContactsSchema,
  messageSchema,
  activateClientSchema,
  updateClientCredentialsSchema
};
