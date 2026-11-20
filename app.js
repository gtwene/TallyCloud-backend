const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { apiLimiter, aiLimiter } = require('./middlewares/rateLimiter');

const app = express();

// Trust reverse proxy headers (Render / Vercel / Cloudflare) for accurate rate limiting
app.set('trust proxy', 1);

// HTTP Security Headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// ==================== MIDDLEWARE ====================

// Body parser
app.use(
  express.json({
    limit: '10mb',
    verify: (req, res, buf) => {
      req.rawBody = buf;
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// CORS configuration (allow configured origins, frontend URL, and Vercel deployments)
const allowedOriginsList = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
if (process.env.FRONTEND_URL) {
  allowedOriginsList.push(process.env.FRONTEND_URL.trim().replace(/\/+$/, ''));
}

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow server-to-server requests (Paystack webhooks, curl, health checks)
      if (!origin) return callback(null, true);

      const isExplicitlyAllowed = allowedOriginsList.includes(origin);
      const isLocalDev = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
      const isVercelApp = /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin);

      if (isExplicitlyAllowed || isLocalDev || isVercelApp) {
        return callback(null, true);
      }

      return callback(new Error('CORS policy: Origin not allowed'), false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-paystack-signature', 'x-business-id'],
  })
);

// General rate limiter on all API routes
app.use('/api/v1', apiLimiter);

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// ==================== ROUTES ====================

// Health check route
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'POS System API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV
  });
});

// Import routes
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const roleRoutes = require('./routes/role.routes');
const businessRoutes = require('./routes/business.routes');
const categoryRoutes = require('./routes/category.routes');
const productRoutes = require('./routes/product.routes');
const taxRoutes = require('./routes/tax.routes');
const paymentMethodRoutes = require('./routes/paymentMethod.routes');
const saleRoutes = require('./routes/sale.routes');
const inventoryRoutes = require('./routes/inventory.routes');
const cashDrawerRoutes = require('./routes/cashDrawer.routes');
const recommendationRoutes = require('./routes/recommendation.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const invoiceRoutes = require('./routes/invoice.routes');
const aiRoutes = require('./routes/ai.routes');
const locationRoutes = require('./routes/location.routes');
const stockTransferRoutes = require('./routes/stock-transfer.routes');
const subscriptionRoutes = require('./routes/subscription.routes');
// const debugRoutes = require('./routes/debug.routes'); // COMMENTED OUT

// API routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/roles', roleRoutes);
app.use('/api/v1/business', businessRoutes);
app.use('/api/v1/subscription', subscriptionRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/tax-rules', taxRoutes);
app.use('/api/v1/payment-methods', paymentMethodRoutes);
app.use('/api/v1/sales', saleRoutes);
app.use('/api/v1/inventory', inventoryRoutes);
app.use('/api/v1/cash-drawer', cashDrawerRoutes);
app.use('/api/v1/recommendations', recommendationRoutes);
app.use('/api/v1/analytics', analyticsRoutes);
app.use('/api/v1/invoices', invoiceRoutes);
app.use('/api/v1/ai', aiLimiter, aiRoutes);
app.use('/api/v1/locations', locationRoutes);
app.use('/api/v1/stock-transfers', stockTransferRoutes);

// app.use('/api/v1/debug', debugRoutes); // COMMENTED OUT

// ==================== ERROR HANDLING ====================

// 404 handler
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);

  const statusCode = err.statusCode || 500;
  const isProd = process.env.NODE_ENV === 'production';
  const message =
    isProd && statusCode >= 500
      ? 'Internal Server Error'
      : err.message || 'Internal Server Error';

  res.status(statusCode).json({
    success: false,
    message,
    ...(!isProd && { stack: err.stack })
  });
});

module.exports = app;