const prisma = require('../config/database');
const { hashPassword, comparePassword } = require('../utils/password');
const { generateToken } = require('../utils/jwt');
const businessService = require('./business.service');
const notificationService = require('./notification.service');
const planTierService = require('./planTier.service');

const SYSTEM_ROLES = {
  SUPER_ADMIN: {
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
      'full_access'
    ],
    isSystem: true
  },
  ADMIN: {
    name: 'ADMIN',
    description: 'Company Owner / Administrator with full company access',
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
      'manage_cash_drawer'
    ],
    isSystem: true
  },
  MANAGER: {
    name: 'MANAGER',
    description: 'Store Manager with operational access',
    permissions: [
      'manage_categories',
      'manage_products',
      'manage_inventory',
      'view_reports',
      'manage_customers',
      'process_sales',
      'manage_cash_drawer'
    ],
    isSystem: true
  },
  CASHIER: {
    name: 'CASHIER',
    description: 'Cashier with POS and sales access',
    permissions: [
      'process_sales',
      'view_products',
      'manage_cash_drawer'
    ],
    isSystem: true
  }
};

const STARTER_CATEGORIES_BY_TYPE = {
  COFFEE_SHOP: [
    { name: 'Hot Coffee & Espresso', icon: '☕', color: '#78350f', sortOrder: 1, description: 'Espresso, Americano, Latte, Cappuccino' },
    { name: 'Iced Coffee & Cold Brew', icon: '🧊', color: '#0284c7', sortOrder: 2, description: 'Iced lattes, cold brew, frappes' },
    { name: 'Tea & Matcha', icon: '🍵', color: '#16a34a', sortOrder: 3, description: 'Herbal teas, chai, matcha' },
    { name: 'Pastries & Bakery', icon: '🥐', color: '#d97706', sortOrder: 4, description: 'Croissants, muffins, cakes' },
    { name: 'Sandwiches & Snacks', icon: '🥪', color: '#ea580c', sortOrder: 5, description: 'Light meals and grab-and-go snacks' }
  ],
  BOBA_TEA: [
    { name: 'Milk Teas', icon: '🧋', color: '#9333ea', sortOrder: 1, description: 'Classic and flavored bubble milk teas' },
    { name: 'Fruit Teas', icon: '🍓', color: '#e11d48', sortOrder: 2, description: 'Fresh fruit infused teas' },
    { name: 'Smoothies & Slushes', icon: '🥤', color: '#0284c7', sortOrder: 3, description: 'Blended fruit and milk slushes' },
    { name: 'Toppings & Extras', icon: '✨', color: '#d97706', sortOrder: 4, description: 'Tapioca pearls, popping boba, jelly' },
    { name: 'Snacks & Desserts', icon: '🧇', color: '#ea580c', sortOrder: 5, description: 'Waffles, mochi, light bites' }
  ],
  SUPERMARKET: [
    { name: 'Beverages & Drinks', icon: '🥤', color: '#0284c7', sortOrder: 1, description: 'Water, soft drinks, juices' },
    { name: 'Groceries & Staples', icon: '🌾', color: '#d97706', sortOrder: 2, description: 'Rice, oil, canned goods, pasta' },
    { name: 'Dairy, Eggs & Chilled', icon: '🥛', color: '#2563eb', sortOrder: 3, description: 'Milk, cheese, yogurt, eggs' },
    { name: 'Snacks & Confectionery', icon: '🍪', color: '#ea580c', sortOrder: 4, description: 'Biscuits, chocolates, crisps' },
    { name: 'Household & Cleaning', icon: '🧼', color: '#0d9488', sortOrder: 5, description: 'Detergents, toiletries, paper goods' },
    { name: 'Personal Care & Beauty', icon: '🧴', color: '#9333ea', sortOrder: 6, description: 'Soaps, lotions, oral care' }
  ],
  PHARMACY: [
    { name: 'Prescription Medicines', icon: '💊', color: '#0284c7', sortOrder: 1, description: 'Dispensed prescription medications' },
    { name: 'OTC & Pain Relief', icon: '🩹', color: '#e11d48', sortOrder: 2, description: 'Analgesics, cold & flu, allergy relief' },
    { name: 'Vitamins & Supplements', icon: '🌿', color: '#16a34a', sortOrder: 3, description: 'Multivitamins, immune boosters, minerals' },
    { name: 'First Aid & Medical Supplies', icon: '🩺', color: '#dc2626', sortOrder: 4, description: 'Bandages, antiseptics, diagnostics' },
    { name: 'Mother & Baby Care', icon: '🍼', color: '#9333ea', sortOrder: 5, description: 'Formula, diapers, baby essentials' },
    { name: 'Personal Care & Hygiene', icon: '🧴', color: '#0d9488', sortOrder: 6, description: 'Skincare, oral care, hygiene products' }
  ],
  RESTAURANT: [
    { name: 'Starters & Appetizers', icon: '🥗', color: '#16a34a', sortOrder: 1, description: 'Soups, salads, small plates' },
    { name: 'Main Courses', icon: '🍽️', color: '#ea580c', sortOrder: 2, description: 'Local and continental entrees' },
    { name: 'Grills & Sides', icon: '🍗', color: '#d97706', sortOrder: 3, description: 'Grilled meats, fish, and side dishes' },
    { name: 'Drinks & Beverages', icon: '🥂', color: '#0284c7', sortOrder: 4, description: 'Soft drinks, juices, water, cocktails' },
    { name: 'Desserts', icon: '🍰', color: '#e11d48', sortOrder: 5, description: 'Cakes, ice cream, fruit platters' }
  ],
  BAKERY: [
    { name: 'Breads & Loaves', icon: '🍞', color: '#d97706', sortOrder: 1, description: 'Freshly baked daily breads' },
    { name: 'Cakes & Slices', icon: '🎂', color: '#e11d48', sortOrder: 2, description: 'Celebration cakes and slices' },
    { name: 'Pastries & Savories', icon: '🥐', color: '#ea580c', sortOrder: 3, description: 'Pies, croissants, sausage rolls' },
    { name: 'Cookies & Biscuits', icon: '🍪', color: '#78350f', sortOrder: 4, description: 'Fresh cookies, brownies, bars' },
    { name: 'Beverages', icon: '☕', color: '#0284c7', sortOrder: 5, description: 'Coffee, tea, cold drinks' }
  ],
  DEFAULT: [
    { name: 'General Products', icon: '📦', color: '#10b981', sortOrder: 1, description: 'Main store merchandise' },
    { name: 'Featured Items', icon: '⭐', color: '#f59e0b', sortOrder: 2, description: 'Popular and promoted items' },
    { name: 'Accessories & Extras', icon: '🏷️', color: '#3b82f6', sortOrder: 3, description: 'Add-ons and accessories' }
  ]
};

class AuthService {
  /**
   * Ensure base system roles exist in the database
   */
  async ensureSystemRoles() {
    const existingAdmin = await prisma.role.findUnique({
      where: { name: 'ADMIN' }
    });
    if (existingAdmin) {
      return { ADMIN: existingAdmin };
    }

    const roles = {};
    for (const [key, roleDef] of Object.entries(SYSTEM_ROLES)) {
      roles[key] = await prisma.role.upsert({
        where: { name: roleDef.name },
        update: {
          permissions: roleDef.permissions,
          isSystem: true
        },
        create: roleDef
      });
    }
    return roles;
  }

  /**
   * Get public setup options for company registration
   */
  getSetupOptions() {
    return {
      businessTypes: businessService.getBusinessTypes(),
      currencies: businessService.getSupportedCurrencies(),
      timezones: businessService.getSupportedTimezones()
    };
  }

  /**
   * Look up a company workspace by its URL slug
   */
  async getWorkspaceBySlug(slug) {
    return businessService.getPublicWorkspaceBySlug(slug);
  }

  /**
   * Self-service Company & Owner Account Registration (Multi-Tenant Onboarding)
   * @param {Object} registrationData
   * @returns {Object} Created user, business, location, and JWT token
   */
  async registerBusiness(registrationData) {
    const {
      // Company fields
      businessName,
      businessType = 'RETAIL',
      currency = 'GHS',
      timezone = 'Africa/Accra',
      country = 'Ghana',
      city,
      address,
      businessPhone,
      businessEmail,
      taxNumber,
      enableTax = false,
      taxName = 'VAT',
      taxRate = 0,
      seedStarterData = true,
      // Owner fields
      firstName,
      lastName,
      email,
      username,
      password,
      phone
    } = registrationData;

    // 1. Ensure system roles exist
    const roles = await this.ensureSystemRoles();
    const adminRole = roles.ADMIN;

    // 2. Check if email or username already exists in a single query
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { username }]
      },
      select: { email: true, username: true }
    });
    if (existingUser) {
      if (existingUser.email === email) {
        throw new Error('An account with this email already exists');
      }
      throw new Error('This username is already taken');
    }

    // 3. Hash password
    const hashedPassword = await hashPassword(password);

    // 4. Fetch live FREE tier limits & create Company, Owner User, Main Location, Default Payment Methods & Starter Categories
    const freeTier = await planTierService.getTierByCode('FREE').catch(() => null);
    const result = await prisma.$transaction(async (tx) => {
      // Create Company Tenant
      const business = await tx.businessConfig.create({
        data: {
          businessName: businessName.trim(),
          businessType,
          email: businessEmail || email,
          phone: businessPhone || phone || null,
          address: address || null,
          city: city || null,
          country: country || 'Ghana',
          taxNumber: taxNumber || null,
          currency: currency || 'GHS',
          timezone: timezone || 'Africa/Accra',
          enableTax: Boolean(enableTax),
          taxName: enableTax ? (taxName || 'VAT') : null,
          taxRate: enableTax && taxRate ? Number(taxRate) : null,
          receiptHeader: `Welcome to ${businessName.trim()}`,
          receiptFooter: 'Thank you for your business!',
          planTier: 'FREE',
          subscriptionStatus: 'ACTIVE',
          maxProducts: freeTier?.maxProducts ?? 30,
          maxUsers: freeTier?.maxUsers ?? 2,
          maxLocations: freeTier?.maxLocations ?? 1,
          maxMonthlySales: freeTier?.maxMonthlySales ?? 150,
          isActive: true
        }
      });

      // Create Company Owner User (ADMIN)
      const owner = await tx.user.create({
        data: {
          email,
          username,
          password: hashedPassword,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: phone || businessPhone || null,
          roleId: adminRole.id,
          businessId: business.id,
          isActive: true
        }
      });

      // Create Default Main Location
      const mainLocation = await tx.location.create({
        data: {
          businessId: business.id,
          name: `${businessName.trim()} - Main Store`,
          code: 'MAIN-001',
          type: 'STORE',
          address: address || null,
          city: city || null,
          country: country || 'Ghana',
          phone: businessPhone || phone || null,
          email: businessEmail || email || null,
          currency: currency || 'GHS',
          timezone: timezone || 'Africa/Accra',
          managerId: owner.id,
          isMain: true,
          isActive: true
        }
      });

      const categoriesToCreate =
        STARTER_CATEGORIES_BY_TYPE[businessType] ||
        STARTER_CATEGORIES_BY_TYPE.DEFAULT;

      // Run independent post-creation setup operations concurrently
      const [updatedOwner] = await Promise.all([
        // Link Owner User to Main Location
        tx.user.update({
          where: { id: owner.id },
          data: { locationId: mainLocation.id },
          select: {
            id: true,
            email: true,
            username: true,
            firstName: true,
            lastName: true,
            phone: true,
            isActive: true,
            businessId: true,
            locationId: true,
            role: {
              select: {
                id: true,
                name: true,
                permissions: true
              }
            },
            business: {
              select: {
                id: true,
                businessName: true,
                businessType: true,
                currency: true,
                planTier: true,
                subscriptionStatus: true,
                maxProducts: true,
                maxUsers: true,
                maxLocations: true,
                maxMonthlySales: true
              }
            },
            createdAt: true
          }
        }),

        // Create Default Payment Methods for this company
        tx.paymentMethod.createMany({
          data: [
            {
              businessId: business.id,
              name: 'CASH',
              description: 'Cash payment',
              icon: '💵',
              isActive: true,
              sortOrder: 1,
              requiresReference: false
            },
            {
              businessId: business.id,
              name: 'MOBILE_MONEY',
              description: 'Mobile Money (MTN, Telecel, AT)',
              icon: '📱',
              isActive: true,
              sortOrder: 2,
              requiresReference: true
            },
            {
              businessId: business.id,
              name: 'CARD',
              description: 'Debit/Credit Card payment',
              icon: '💳',
              isActive: true,
              sortOrder: 3,
              requiresReference: true
            },
            {
              businessId: business.id,
              name: 'BANK_TRANSFER',
              description: 'Direct bank transfer',
              icon: '🏦',
              isActive: true,
              sortOrder: 4,
              requiresReference: true
            }
          ]
        }),

        // Create Default Receipt Template
        tx.receiptTemplate.create({
          data: {
            businessId: business.id,
            name: 'Default Receipt',
            isDefault: true,
            headerText: `Welcome to ${businessName.trim()}`,
            footerText: 'Thank you for your patronage!',
            paperSize: '80mm',
            isActive: true
          }
        }),

        // Create Default Tax Rule if enabled
        enableTax && Number(taxRate) > 0
          ? tx.taxRule.create({
              data: {
                businessId: business.id,
                name: taxName || 'VAT',
                description: `Default ${taxName || 'VAT'} (${taxRate}%)`,
                taxType: 'VAT',
                rate: Number(taxRate),
                applyToAll: true,
                isActive: true
              }
            })
          : Promise.resolve(null),

        // Seed Starter Categories based on Business Type if requested
        seedStarterData !== false
          ? tx.category.createMany({
              data: categoriesToCreate.map((cat) => ({
                businessId: business.id,
                name: cat.name,
                description: cat.description,
                icon: cat.icon,
                color: cat.color,
                sortOrder: cat.sortOrder,
                isActive: true
              }))
            })
          : Promise.resolve(null)
      ]);

      return {
        user: updatedOwner,
        business,
        location: mainLocation
      };
    }, {
      maxWait: 15000,
      timeout: 30000
    });

    // Generate JWT token with businessId
    const token = generateToken({
      id: result.user.id,
      email: result.user.email,
      username: result.user.username,
      roleId: result.user.role.id,
      roleName: result.user.role.name,
      businessId: result.business.id
    });

    const slug = businessService.slugify(result.business.businessName);
    const businessWithSlug = { ...result.business, slug };
    const userWithSlug = {
      ...result.user,
      business: result.user.business
        ? { ...result.user.business, slug }
        : businessWithSlug
    };

    // Fire-and-forget welcome SMS & Email to new company owner + alert Platform Super Admins
    notificationService
      .notifyCompanyRegistered({
        business: businessWithSlug,
        owner: result.user,
        slug,
      })
      .catch((err) => console.error('Company registration notification error:', err));

    return {
      user: userWithSlug,
      business: businessWithSlug,
      location: result.location,
      token
    };
  }

  /**
   * Register a new user
   * @param {Object} userData - User registration data
   * @returns {Object} Created user and token
   */
  async register(userData) {
    const { email, username, password, firstName, lastName, phone, roleId, businessId } = userData;

    // Check if email already exists
    const existingEmail = await prisma.user.findUnique({
      where: { email }
    });

    if (existingEmail) {
      throw new Error('Email already exists');
    }

    // Check if username already exists
    const existingUsername = await prisma.user.findUnique({
      where: { username }
    });

    if (existingUsername) {
      throw new Error('Username already exists');
    }

    // Verify role exists
    const role = await prisma.role.findUnique({
      where: { id: roleId }
    });

    if (!role) {
      throw new Error('Invalid role ID');
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        username,
        password: hashedPassword,
        firstName,
        lastName,
        phone,
        roleId,
        ...(businessId ? { businessId } : {})
      },
      select: {
        id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        phone: true,
        isActive: true,
        businessId: true,
        locationId: true,
        role: {
          select: {
            id: true,
            name: true,
            permissions: true
          }
        },
        createdAt: true
      }
    });

    // Generate token
    const token = generateToken({
      id: user.id,
      email: user.email,
      username: user.username,
      roleId: user.role.id,
      roleName: user.role.name,
      businessId: user.businessId
    });

    return { user, token };
  }

  /**
   * Login user
   * @param {String} username - Username or email
   * @param {String} password - Password
   * @returns {Object} User and token
   */
  async login(username, password) {
    // Find user by username or email
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: username },
          { email: username }
        ]
      },
      include: {
        role: {
          select: {
            id: true,
            name: true,
            permissions: true
          }
        },
        business: {
          select: {
            id: true,
            businessName: true,
            businessType: true,
            currency: true,
            planTier: true,
            subscriptionStatus: true,
            maxProducts: true,
            maxUsers: true,
            maxLocations: true,
            maxMonthlySales: true,
            isActive: true
          }
        }
      }
    });

    if (!user) {
      throw new Error('Invalid credentials');
    }

    // Check if user is active
    if (!user.isActive) {
      throw new Error('Account is deactivated. Please contact administrator');
    }

    // Check if company is active
    if (
      user.role.name !== 'SUPER_ADMIN' &&
      user.business &&
      (!user.business.isActive || user.business.subscriptionStatus === 'SUSPENDED')
    ) {
      throw new Error('Your company account is suspended. Please contact support.');
    }

    // Verify password
    const isPasswordValid = await comparePassword(password, user.password);

    if (!isPasswordValid) {
      throw new Error('Invalid credentials');
    }

    // Remove password and pinHash from response and attach workspace slug
    const { password: _, pinHash: __, ...userWithoutPassword } = user;
    if (userWithoutPassword.business) {
      userWithoutPassword.business = {
        ...userWithoutPassword.business,
        slug: businessService.slugify(userWithoutPassword.business.businessName)
      };
    }

    // Generate token
    const token = generateToken({
      id: user.id,
      email: user.email,
      username: user.username,
      roleId: user.role.id,
      roleName: user.role.name,
      businessId: user.businessId
    });

    return { user: userWithoutPassword, token };
  }

  /**
   * Get user profile
   * @param {String} userId - User ID
   * @returns {Object} User profile
   */
  async getProfile(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        phone: true,
        isActive: true,
        businessId: true,
        locationId: true,
        role: {
          select: {
            id: true,
            name: true,
            permissions: true
          }
        },
        business: {
          select: {
            id: true,
            businessName: true,
            businessType: true,
            currency: true,
            planTier: true,
            subscriptionStatus: true,
            maxProducts: true,
            maxUsers: true,
            maxLocations: true,
            maxMonthlySales: true
          }
        },
        createdAt: true,
        updatedAt: true
      }
    });

    if (!user) {
      throw new Error('User not found');
    }

    if (user.business) {
      user.business = {
        ...user.business,
        slug: businessService.slugify(user.business.businessName)
      };
    }

    return user;
  }

  /**
   * Change user password
   * @param {String} userId - User ID
   * @param {String} currentPassword - Current password
   * @param {String} newPassword - New password
   * @returns {Boolean} Success status
   */
  async changePassword(userId, currentPassword, newPassword) {
    // Get user with password
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Verify current password
    const isPasswordValid = await comparePassword(currentPassword, user.password);

    if (!isPasswordValid) {
      throw new Error('Current password is incorrect');
    }

    // Hash new password
    const hashedPassword = await hashPassword(newPassword);

    // Update password
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword }
    });

    return true;
  }

  /**
   * Set or update Manager/Admin Override PIN (4-6 digits)
   */
  async setManagerPin(userId, pin) {
    if (!pin || !/^\d{4,6}$/.test(String(pin))) {
      throw new Error('Override PIN must be 4 to 6 digits');
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { role: true }
    });

    if (!user) {
      throw new Error('User not found');
    }

    const allowedRoles = ['SUPER_ADMIN', 'ADMIN', 'MANAGER'];
    if (!allowedRoles.includes(user.role?.name)) {
      throw new Error('Only Owners, Admins, or Managers can set an override PIN');
    }

    const pinHash = await hashPassword(String(pin));
    await prisma.user.update({
      where: { id: userId },
      data: { pinHash }
    });

    return true;
  }

  /**
   * Check if business has any Manager Override PIN configured and if current user has one
   */
  async getPinStatus(userId, businessId) {
    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { pinHash: true }
    });

    const whereClause = {
      isActive: true,
      pinHash: { not: null },
      role: { name: { in: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'] } }
    };
    if (businessId) {
      whereClause.businessId = businessId;
    }

    const configuredCount = await prisma.user.count({ where: whereClause });

    return {
      hasPinConfigured: configuredCount > 0,
      userHasPin: Boolean(currentUser?.pinHash)
    };
  }

  /**
   * Verify a Manager/Admin Override PIN within the business
   */
  async verifyManagerPin(pin, businessId) {
    if (!pin || !/^\d{4,6}$/.test(String(pin))) {
      throw new Error('Please enter a valid 4 to 6 digit PIN');
    }

    const whereClause = {
      isActive: true,
      pinHash: { not: null },
      role: { name: { in: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'] } }
    };
    if (businessId) {
      whereClause.businessId = businessId;
    }

    const managers = await prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        pinHash: true,
        role: { select: { name: true } }
      }
    });

    if (managers.length === 0) {
      throw new Error('No Manager Override PIN is configured for this business yet');
    }

    for (const mgr of managers) {
      const match = await comparePassword(String(pin), mgr.pinHash);
      if (match) {
        return {
          authorized: true,
          managerId: mgr.id,
          managerName: `${mgr.firstName} ${mgr.lastName}`.trim(),
          role: mgr.role?.name
        };
      }
    }

    throw new Error('Invalid Manager PIN');
  }
}

module.exports = new AuthService();
