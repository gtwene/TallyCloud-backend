const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Default permissions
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
    'manage_categories',
    'manage_products',
    'manage_inventory',
    'view_reports',
    'manage_customers',
    'process_sales',
    'manage_cash_drawer'
  ];

  const managerPermissions = [
    'manage_products',
    'manage_inventory',
    'view_reports',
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
    update: {},
    create: {
      name: 'SUPER_ADMIN',
      description: 'Super Administrator with full system access',
      permissions: superAdminPermissions,
      isSystem: true
    }
  });
  console.log('✅ SUPER_ADMIN role created');

  const adminRole = await prisma.role.upsert({
    where: { name: 'ADMIN' },
    update: {},
    create: {
      name: 'ADMIN',
      description: 'Administrator with management access',
      permissions: adminPermissions,
      isSystem: true
    }
  });
  console.log('✅ ADMIN role created');

  const managerRole = await prisma.role.upsert({
    where: { name: 'MANAGER' },
    update: {},
    create: {
      name: 'MANAGER',
      description: 'Manager with operational access',
      permissions: managerPermissions,
      isSystem: true
    }
  });
  console.log('✅ MANAGER role created');

  const cashierRole = await prisma.role.upsert({
    where: { name: 'CASHIER' },
    update: {},
    create: {
      name: 'CASHIER',
      description: 'Cashier with limited access',
      permissions: cashierPermissions,
      isSystem: true
    }
  });
  console.log('✅ CASHIER role created');

  // Create default SUPER_ADMIN user
  console.log('Creating default SUPER_ADMIN user...');
  
  const hashedPassword = await bcrypt.hash('admin123', 10);
  
  const superAdmin = await prisma.user.upsert({
    where: { email: 'admin@pos.com' },
    update: {},
    create: {
      email: 'admin@pos.com',
      username: 'superadmin',
      password: hashedPassword,
      firstName: 'Super',
      lastName: 'Admin',
      phone: '0200000000',
      roleId: superAdminRole.id,
      isActive: true
    }
  });
  console.log('✅ SUPER_ADMIN user created');
  console.log('📧 Email: admin@pos.com');
  console.log('🔑 Password: admin123');

  // Create default business configuration
  console.log('Creating default business configuration...');
  
  await prisma.businessConfig.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      businessName: 'My Business',
      businessType: 'RETAIL',
      currency: 'GHS',
      timezone: 'Africa/Accra',
      country: 'Ghana',
      isActive: true
    }
  });
  console.log('✅ Default business configuration created');

  // Create default payment methods
  console.log('Creating default payment methods...');
  
  await prisma.paymentMethod.createMany({
    data: [
      {
        name: 'CASH',
        description: 'Cash payment',
        icon: '💵',
        isActive: true,
        sortOrder: 1
      },
      {
        name: 'MOBILE_MONEY',
        description: 'Mobile money payment',
        icon: '📱',
        requiresReference: true,
        isActive: true,
        sortOrder: 2
      },
      {
        name: 'BOLT',
        description: 'Bolt / Bolt Food',
        icon: '⚡',
        requiresReference: false,
        isActive: true,
        sortOrder: 3
      },
      {
        name: 'CARD',
        description: 'Card payment (Debit/Credit)',
        icon: '💳',
        isActive: false,
        sortOrder: 4
      },
      {
        name: 'BANK_TRANSFER',
        description: 'Bank transfer',
        icon: '🏦',
        requiresReference: true,
        isActive: false,
        sortOrder: 5
      }
    ],
    skipDuplicates: true
  });
  console.log('✅ Default payment methods created');

  // Create default receipt template
  console.log('Creating default receipt template...');
  
  await prisma.receiptTemplate.upsert({
    where: { name: 'Default Template' },
    update: {},
    create: {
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
  console.log('✅ Default receipt template created');

  console.log('');
  console.log('🎉 Database seeding completed successfully!');
  console.log('');
  console.log('='.repeat(60));
  console.log('📝 Default Login Credentials:');
  console.log('   Email: admin@pos.com');
  console.log('   Username: superadmin');
  console.log('   Password: admin123');
  console.log('='.repeat(60));
  console.log('');
  console.log('⚠️  Please change the default password after first login!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });