const rateLimit = require('express-rate-limit');

const buildHandler = (message) => (req, res) => {
  res.status(429).json({
    success: false,
    code: 'RATE_LIMIT_EXCEEDED',
    message,
  });
};

// Strict brute-force protection for login
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  handler: buildHandler('Too many login attempts. Please wait 15 minutes and try again.'),
});

// Strict protection for 4-6 digit Manager Override PIN verification
const pinVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 6,
  standardHeaders: true,
  legacyHeaders: false,
  handler: buildHandler('Too many invalid PIN attempts. Manager PIN verification is locked for 15 minutes.'),
});

// Anti-spam protection for public company registration (protects DB & SMS/Email credits)
const signupLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  handler: buildHandler('Too many workspace registrations from this IP. Please try again later.'),
});

// Cost-protection limiter for OpenAI / AI endpoints
const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  handler: buildHandler('AI request limit reached. Please wait a few minutes before sending more queries.'),
});

// General API DoS/scraping limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  handler: buildHandler('Too many requests from this IP. Please slow down and try again shortly.'),
});

// Anti-spam protection for password reset OTP requests (protects SMS credits)
const otpRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: buildHandler('Too many OTP requests. Please wait 15 minutes before requesting another code.'),
});

// Brute-force protection for 6-digit OTP verification
const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  handler: buildHandler('Too many invalid OTP attempts. Please wait 15 minutes and request a new code.'),
});

module.exports = {
  loginLimiter,
  pinVerifyLimiter,
  signupLimiter,
  aiLimiter,
  apiLimiter,
  otpRequestLimiter,
  otpVerifyLimiter,
};
