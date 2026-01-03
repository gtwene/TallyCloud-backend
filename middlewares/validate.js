const { validationResult } = require('express-validator');
const { errorResponse } = require('../utils/response');

/**
 * Middleware to validate request using express-validator
 * Checks for validation errors and returns formatted error response
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map(error => ({
      field: error.path || error.param,
      message: error.msg
    }));

    return errorResponse(res, 400, 'Validation failed', formattedErrors);
  }
  
  next();
};

module.exports = validate;