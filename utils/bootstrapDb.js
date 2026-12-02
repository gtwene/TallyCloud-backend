const bcrypt = require('bcryptjs');
const prisma = require('../config/database');
const { runWithTenant } = require('./tenantContext');
const planTierService = require('../services/planTier.service');

const CORE_ROLES = [
  {
    name: 'SUPER_ADMIN',
    description: 'Platform Super Administrator with full system access',
    permissions: [
      'manage_users',
      'manage_roles',
      'manage_business_config',
      'manage_categories',
      'manage_products',
      'manage_tax_rules',
      'manage_discounts',
      'manage_payment_methods',
      'manage_inventory',
      'view_reports',
      'manage_customers',
      'process_sales',
      'manage_cash_drawer',
      'full_access',
    ],
  },
  {
    name: 'ADMIN',
    description: 'Business Owner / Administrator',
    permissions: [
      'manage_users',
      'manage_business_config',
      'manage_categories',
      'manage_products',
      'manage_tax_rules',
      'manage_discounts',
      'manage_payment_methods',
      'manage_inventory',
      'view_reports',
      'manage_customers',
      'process_sales',
      'manage_cash_drawer',
    ],
  },
  {
    name: 'MANAGER',
    description: 'Store Manager',
    permissions: [
      'manage_categories',
      'manage_products',
      'manage_inventory',
      'view_reports',
      'manage_customers',
      'process_sales',
      'manage_cash_drawer',
    ],
  },
  {
    name: 'CASHIER',
    description: 'Point of Sale Cashier',
    permissions: ['process_sales', 'view_products', 'manage_cash_drawer'],
  },
];

async function ensureBootstrapData() {
  try {
    await runWithTenant({ bypassTenant: true }, async () => {
      // 1. Ensure core roles exist
      let superAdminRole = null;
      for (const r of CORE_ROLES) {
        const upserted = await prisma.role.upsert({
          where: { name: r.name },
          update: {},
          create: {
            name: r.name,
            description: r.description,
            permissions: r.permissions,
          },
        });
        if (r.name === 'SUPER_ADMIN') superAdminRole = upserted;
      }

      // 2. If database has zero users, seed initial Super Admin account
      const userCount = await prisma.user.count();
      if (userCount === 0 && superAdminRole) {
        const defaultPass = process.env.SUPER_ADMIN_DEFAULT_PASSWORD || 'admin123';
        const hashedPassword = await bcrypt.hash(defaultPass, 10);
        await prisma.user.create({
          data: {
            email: process.env.SUPER_ADMIN_EMAIL || 'admin@pos.com',
            username: process.env.SUPER_ADMIN_USERNAME || 'superadmin',
            password: hashedPassword,
            firstName: 'Super',
            lastName: 'Admin',
            isActive: true,
            roleId: superAdminRole.id,
          },
        });
        console.log('🌱 Bootstrapped initial SUPER_ADMIN account on fresh database.');
      }

      // 3. Ensure default subscription plan tiers exist
      await planTierService.ensureSeededTiers();
    });
  } catch (err) {
    console.error('⚠️ Bootstrap DB check warning:', err.message);
  }
}

module.exports = { ensureBootstrapData };
