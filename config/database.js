const { PrismaClient } = require('@prisma/client');
const { getCurrentBusinessId, getTenantContext } = require('../utils/tenantContext');

const TENANT_MODELS = new Set([
  'User',
  'Category',
  'Product',
  'TaxRule',
  'DiscountRule',
  'PaymentMethod',
  'Sale',
  'InventoryLog',
  'CashDrawerLog',
  'ReceiptTemplate',
  'Customer',
  'Location',
  'StockTransfer',
]);

const basePrisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  transactionOptions: {
    maxWait: 15000,
    timeout: 30000,
  },
});

const prisma = basePrisma.$extends({
  query: {
    $allModels: {
      async findMany({ model, args, query }) {
        const businessId = getCurrentBusinessId();
        if (businessId && TENANT_MODELS.has(model)) {
          args.where = { ...args.where };
          if (args.where.businessId === undefined) {
            args.where.businessId = businessId;
          }
        }
        return query(args);
      },

      async findFirst({ model, args, query }) {
        const businessId = getCurrentBusinessId();
        if (businessId) {
          if (TENANT_MODELS.has(model)) {
            args.where = { ...args.where };
            if (args.where.businessId === undefined) {
              args.where.businessId = businessId;
            }
          } else if (model === 'BusinessConfig') {
            args.where = { ...args.where };
            if (args.where.id === undefined) {
              args.where.id = businessId;
            }
          }
        }
        return query(args);
      },

      async findUnique({ model, args, query }) {
        const businessId = getCurrentBusinessId();
        const ctx = getTenantContext();

        // Allow global email/username uniqueness checks on User
        if (
          !businessId ||
          !TENANT_MODELS.has(model) ||
          (model === 'User' && (args.where?.email || args.where?.username))
        ) {
          return query(args);
        }

        const hadSelect = Boolean(args.select);
        const requestedBusinessId = hadSelect ? Boolean(args.select.businessId) : true;

        if (hadSelect && !requestedBusinessId) {
          args = {
            ...args,
            select: {
              ...args.select,
              businessId: true,
            },
          };
        }

        const result = await query(args);
        if (!result) return null;

        // Allow a user to always read their own user record, otherwise enforce tenant match
        const isOwnUserRecord = model === 'User' && ctx?.userId && result.id === ctx.userId;
        if (!isOwnUserRecord && result.businessId && result.businessId !== businessId) {
          return null;
        }

        if (hadSelect && !requestedBusinessId) {
          delete result.businessId;
        }

        return result;
      },

      async count({ model, args, query }) {
        const businessId = getCurrentBusinessId();
        if (businessId && TENANT_MODELS.has(model)) {
          args.where = { ...args.where };
          if (args.where.businessId === undefined) {
            args.where.businessId = businessId;
          }
        }
        return query(args);
      },

      async aggregate({ model, args, query }) {
        const businessId = getCurrentBusinessId();
        if (businessId && TENANT_MODELS.has(model)) {
          args.where = { ...args.where };
          if (args.where.businessId === undefined) {
            args.where.businessId = businessId;
          }
        }
        return query(args);
      },

      async groupBy({ model, args, query }) {
        const businessId = getCurrentBusinessId();
        if (businessId && TENANT_MODELS.has(model)) {
          args.where = { ...args.where };
          if (args.where.businessId === undefined) {
            args.where.businessId = businessId;
          }
        }
        return query(args);
      },

      async create({ model, args, query }) {
        const businessId = getCurrentBusinessId();
        if (businessId && TENANT_MODELS.has(model)) {
          args.data = { ...args.data };
          if (args.data.businessId === undefined && args.data.business === undefined) {
            args.data.businessId = businessId;
          }
        }
        return query(args);
      },

      async createMany({ model, args, query }) {
        const businessId = getCurrentBusinessId();
        if (businessId && TENANT_MODELS.has(model)) {
          if (Array.isArray(args.data)) {
            args.data = args.data.map((item) => ({
              ...item,
              ...(item.businessId === undefined ? { businessId } : {}),
            }));
          } else if (args.data && args.data.businessId === undefined) {
            args.data = { ...args.data, businessId };
          }
        }
        return query(args);
      },

      async updateMany({ model, args, query }) {
        const businessId = getCurrentBusinessId();
        if (businessId && TENANT_MODELS.has(model)) {
          args.where = { ...args.where };
          if (args.where.businessId === undefined) {
            args.where.businessId = businessId;
          }
        }
        return query(args);
      },

      async deleteMany({ model, args, query }) {
        const businessId = getCurrentBusinessId();
        if (businessId && TENANT_MODELS.has(model)) {
          args.where = { ...args.where };
          if (args.where.businessId === undefined) {
            args.where.businessId = businessId;
          }
        }
        return query(args);
      },
    },
  },
});

// Handle connection
basePrisma.$connect()
  .then(() => {
    console.log('✅ Database connected successfully');
  })
  .catch((error) => {
    console.error('❌ Database connection failed:', error);
    process.exit(1);
  });

// Graceful shutdown
process.on('beforeExit', async () => {
  await basePrisma.$disconnect();
  console.log('Database connection closed');
});

module.exports = prisma;
