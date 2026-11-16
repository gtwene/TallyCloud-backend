require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  const superAdminPermissions = [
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
    'full_access'
  ];

  const adminPermissions = [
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
    'manage_cash_drawer'
  ];

  const managerPermissions = [
    'manage_categories',
    'manage_products',
    'manage_inventory',
    'view_reports',
    'manage_customers',
    'process_sales',
    'manage_cash_drawer'
  ];

  const cashierPermissions = [
    'process_sales',
    'view_products',
    'manage_cash_drawer'
  ];

  // Create roles
  console.log('Creating roles...');

  const superAdminRole = await prisma.role.upsert({
    where: { name: 'SUPER_ADMIN' },
    update: { permissions: superAdminPermissions },
    create: {
      name: 'SUPER_ADMIN',
      description: 'Super Administrator with full platform access',
      permissions: superAdminPermissions,
      isSystem: true
    }
  });
  console.log('✅ SUPER_ADMIN role ready');

  await prisma.role.upsert({
    where: { name: 'ADMIN' },
    update: { permissions: adminPermissions },
    create: {
      name: 'ADMIN',
      description: 'Company Owner / Administrator with full company management access',
      permissions: adminPermissions,
      isSystem: true
    }
  });
  console.log('✅ ADMIN role ready');

  await prisma.role.upsert({
    where: { name: 'MANAGER' },
    update: { permissions: managerPermissions },
    create: {
      name: 'MANAGER',
      description: 'Manager with operational access',
      permissions: managerPermissions,
      isSystem: true
    }
  });
  console.log('✅ MANAGER role ready');

  await prisma.role.upsert({
    where: { name: 'CASHIER' },
    update: { permissions: cashierPermissions },
    create: {
      name: 'CASHIER',
      description: 'Cashier with POS and sales access',
      permissions: cashierPermissions,
      isSystem: true
    }
  });
  console.log('✅ CASHIER role ready');

  // Create default business configuration
  console.log('Creating default business configuration...');
  const defaultBusinessId = '00000000-0000-0000-0000-000000000001';

  const defaultBusiness = await prisma.businessConfig.upsert({
    where: { id: defaultBusinessId },
    update: {},
    create: {
      id: defaultBusinessId,
      businessName: 'My Business',
      businessType: 'RETAIL',
      currency: 'GHS',
      timezone: 'Africa/Accra',
      country: 'Ghana',
      planTier: 'ENTERPRISE',
      subscriptionStatus: 'ACTIVE',
      maxProducts: 10000,
      maxUsers: 500,
      maxLocations: 50,
      maxMonthlySales: 100000,
      isActive: true
    }
  });
  console.log('✅ Default business configuration ready');

  // Create default SUPER_ADMIN user
  console.log('Creating default SUPER_ADMIN user...');
  const hashedPassword = await bcrypt.hash('admin123', 10);

  await prisma.user.upsert({
    where: { email: 'admin@pos.com' },
    update: {
      businessId: defaultBusiness.id
    },
    create: {
      email: 'admin@pos.com',
      username: 'superadmin',
      password: hashedPassword,
      firstName: 'Super',
      lastName: 'Admin',
      phone: '0200000000',
      roleId: superAdminRole.id,
      businessId: defaultBusiness.id,
      isActive: true
    }
  });
  console.log('✅ SUPER_ADMIN user ready');

  // Backfill any existing records that have null businessId
  const tablesToBackfill = [
    'user',
    'category',
    'product',
    'taxRule',
    'discountRule',
    'paymentMethod',
    'sale',
    'inventoryLog',
    'cashDrawerLog',
    'receiptTemplate',
    'customer',
    'location',
    'stockTransfer'
  ];

  for (const modelName of tablesToBackfill) {
    if (prisma[modelName]) {
      await prisma[modelName].updateMany({
        where: { businessId: null },
        data: { businessId: defaultBusiness.id }
      });
    }
  }

  // Create default payment methods for default business
  console.log('Creating default payment methods...');
  const defaultMethods = [
    {
      businessId: defaultBusiness.id,
      name: 'CASH',
      description: 'Cash payment',
      icon: '💵',
      isActive: true,
      sortOrder: 1
    },
    {
      businessId: defaultBusiness.id,
      name: 'MOBILE_MONEY',
      description: 'Mobile money payment',
      icon: '📱',
      requiresReference: true,
      isActive: true,
      sortOrder: 2
    },
    {
      businessId: defaultBusiness.id,
      name: 'BOLT',
      description: 'Bolt / Bolt Food',
      icon: '⚡',
      requiresReference: false,
      isActive: true,
      sortOrder: 3
    },
    {
      businessId: defaultBusiness.id,
      name: 'CARD',
      description: 'Card payment (Debit/Credit)',
      icon: '💳',
      isActive: true,
      sortOrder: 4
    },
    {
      businessId: defaultBusiness.id,
      name: 'BANK_TRANSFER',
      description: 'Bank transfer',
      icon: '🏦',
      requiresReference: true,
      isActive: true,
      sortOrder: 5
    }
  ];

  for (const pm of defaultMethods) {
    const exists = await prisma.paymentMethod.findFirst({
      where: { businessId: defaultBusiness.id, name: pm.name }
    });
    if (!exists) {
      await prisma.paymentMethod.create({ data: pm });
    }
  }
  console.log('✅ Default payment methods ready');

  // Create default receipt template
  const existingTemplate = await prisma.receiptTemplate.findFirst({
    where: { businessId: defaultBusiness.id, name: 'Default Template' }
  });
  if (!existingTemplate) {
    await prisma.receiptTemplate.create({
      data: {
        businessId: defaultBusiness.id,
        name: 'Default Template',
        isDefault: true,
        showLogo: true,
        showBusinessName: true,
        showAddress: true,
        showContact: true,
        showBarcode: false,
        showItemDetails: true,
        showTaxBreakdown: true,
        showThankYou: true,
        footerText: 'Thank you for your business!',
        paperSize: '80mm',
        isActive: true
      }
    });
  }
  console.log('✅ Default receipt template ready');

  console.log('');
  console.log('🎉 Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
