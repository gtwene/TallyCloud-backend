/**
 * SaaS Plan Tiers & Default Limits Configuration
 */
const PLAN_TIERS = {
  FREE: {
    code: 'FREE',
    name: 'Starter Free',
    price: 0,
    currency: 'GHS',
    billingPeriod: 'forever',
    description: 'For new micro-businesses testing the POS system',
    maxProducts: 30,
    maxUsers: 2,
    maxLocations: 1,
    maxMonthlySales: 150,
    features: {
      aiAssistant: false,
      invoiceExtraction: false,
      stockTransfers: false,
      advancedAnalytics: false,
      thermalPrinting: true
    },
    highlights: [
      'Up to 30 products',
      'Up to 2 staff accounts (Owner + 1 Cashier)',
      '1 store location',
      'Up to 150 sales transactions / month',
      'Standard POS checkout & thermal receipt printing',
      'Basic daily sales reports'
    ]
  },
  STARTER: {
    code: 'STARTER',
    name: 'Growth Plan',
    price: 149,
    currency: 'GHS',
    billingPeriod: 'month',
    description: 'For growing shops, cafes, and pharmacies',
    maxProducts: 250,
    maxUsers: 5,
    maxLocations: 2,
    maxMonthlySales: 1500,
    features: {
      aiAssistant: true,
      invoiceExtraction: true,
      stockTransfers: true,
      advancedAnalytics: true,
      thermalPrinting: true
    },
    highlights: [
      'Up to 250 products',
      'Up to 5 staff accounts',
      'Up to 2 store/warehouse locations & stock transfers',
      'Up to 1,500 sales transactions / month',
      'AI Assistant & AI Invoice Photo Extraction included',
      'Full sales analytics & forecasting'
    ]
  },
  PRO: {
    code: 'PRO',
    name: 'Business Pro',
    price: 349,
    currency: 'GHS',
    billingPeriod: 'month',
    description: 'For busy supermarkets, restaurants, and multi-branch retailers',
    maxProducts: 2000,
    maxUsers: 15,
    maxLocations: 5,
    maxMonthlySales: 999999,
    features: {
      aiAssistant: true,
      invoiceExtraction: true,
      stockTransfers: true,
      advancedAnalytics: true,
      thermalPrinting: true
    },
    highlights: [
      'Up to 2,000 products',
      'Up to 15 staff accounts',
      'Up to 5 store/warehouse locations',
      'Unlimited monthly sales transactions',
      'AI Assistant, Smart Recommendations & Invoice Extraction',
      'Consolidated multi-branch inventory & priority support'
    ]
  },
  ENTERPRISE: {
    code: 'ENTERPRISE',
    name: 'Enterprise Unlimited',
    price: 799,
    currency: 'GHS',
    billingPeriod: 'month',
    description: 'Unlimited scale for large retail chains and franchises',
    maxProducts: 999999,
    maxUsers: 999999,
    maxLocations: 999999,
    maxMonthlySales: 999999,
    features: {
      aiAssistant: true,
      invoiceExtraction: true,
      stockTransfers: true,
      advancedAnalytics: true,
      thermalPrinting: true
    },
    highlights: [
      'Unlimited products & SKUs',
      'Unlimited staff accounts & roles',
      'Unlimited store locations & warehouses',
      'Unlimited monthly sales transactions',
      'Full AI suite, custom onboarding & dedicated SLA'
    ]
  }
};

function getPlanDefaults(planTier = 'FREE') {
  return PLAN_TIERS[planTier] || PLAN_TIERS.FREE;
}

module.exports = {
  PLAN_TIERS,
  getPlanDefaults
};
