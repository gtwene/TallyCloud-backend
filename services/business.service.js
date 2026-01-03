const prisma = require('../config/database');

class BusinessService {
  /**
   * Get business configuration
   * @returns {Object} Business configuration
   */
  async getBusinessConfig() {
    // Get the first (and should be only) business config
    let businessConfig = await prisma.businessConfig.findFirst();

    // If no config exists, create a default one
    if (!businessConfig) {
      businessConfig = await prisma.businessConfig.create({
        data: {
          businessName: 'My Business',
          businessType: 'RETAIL',
          currency: 'GHS',
          timezone: 'Africa/Accra',
          country: 'Ghana',
          dateFormat: 'DD/MM/YYYY',
          timeFormat: '12h',
          isActive: true
        }
      });
    }

    return businessConfig;
  }

  /**
   * Update business configuration
   * @param {Object} updateData - Data to update
   * @returns {Object} Updated business configuration
   */
  async updateBusinessConfig(updateData) {
    // Get existing config
    let businessConfig = await this.getBusinessConfig();

    // Update the configuration
    businessConfig = await prisma.businessConfig.update({
      where: { id: businessConfig.id },
      data: updateData
    });

    return businessConfig;
  }

  /**
   * Get business types
   * @returns {Array} Available business types
   */
  getBusinessTypes() {
    return [
      { value: 'COFFEE_SHOP', label: 'Coffee Shop', icon: '☕' },
      { value: 'BOBA_TEA', label: 'Boba Tea Shop', icon: '🧋' },
      { value: 'SUPERMARKET', label: 'Supermarket', icon: '🏪' },
      { value: 'PHARMACY', label: 'Pharmacy', icon: '💊' },
      { value: 'RESTAURANT', label: 'Restaurant', icon: '🍽️' },
      { value: 'RETAIL', label: 'Retail Store', icon: '🏬' },
      { value: 'GROCERY', label: 'Grocery Store', icon: '🛒' },
      { value: 'BAKERY', label: 'Bakery', icon: '🥖' },
      { value: 'OTHER', label: 'Other', icon: '🏢' }
    ];
  }

  /**
   * Get supported currencies
   * @returns {Array} Available currencies
   */
  getSupportedCurrencies() {
    return [
      { code: 'GHS', name: 'Ghanaian Cedi', symbol: '₵' },
      { code: 'USD', name: 'US Dollar', symbol: '$' },
      { code: 'EUR', name: 'Euro', symbol: '€' },
      { code: 'GBP', name: 'British Pound', symbol: '£' },
      { code: 'NGN', name: 'Nigerian Naira', symbol: '₦' },
      { code: 'ZAR', name: 'South African Rand', symbol: 'R' }
    ];
  }

  /**
   * Get supported timezones
   * @returns {Array} Available timezones
   */
  getSupportedTimezones() {
    return [
      { value: 'Africa/Accra', label: 'Africa/Accra (GMT)' },
      { value: 'Africa/Lagos', label: 'Africa/Lagos (WAT)' },
      { value: 'Africa/Johannesburg', label: 'Africa/Johannesburg (SAST)' },
      { value: 'Africa/Cairo', label: 'Africa/Cairo (EET)' },
      { value: 'Africa/Nairobi', label: 'Africa/Nairobi (EAT)' },
      { value: 'Europe/London', label: 'Europe/London (GMT/BST)' },
      { value: 'America/New_York', label: 'America/New York (EST/EDT)' },
      { value: 'America/Los_Angeles', label: 'America/Los Angeles (PST/PDT)' },
      { value: 'Asia/Dubai', label: 'Asia/Dubai (GST)' }
    ];
  }

  /**
   * Get date formats
   * @returns {Array} Available date formats
   */
  getDateFormats() {
    return [
      { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY (31/12/2024)' },
      { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY (12/31/2024)' },
      { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD (2024-12-31)' }
    ];
  }

  /**
   * Get time formats
   * @returns {Array} Available time formats
   */
  getTimeFormats() {
    return [
      { value: '12h', label: '12-hour (02:30 PM)' },
      { value: '24h', label: '24-hour (14:30)' }
    ];
  }

  /**
   * Reset business configuration to defaults
   * @returns {Object} Reset business configuration
   */
  async resetBusinessConfig() {
    const businessConfig = await this.getBusinessConfig();

    const resetData = {
      businessName: 'My Business',
      businessType: 'RETAIL',
      email: null,
      phone: null,
      address: null,
      city: null,
      state: null,
      country: 'Ghana',
      taxNumber: null,
      logo: null,
      currency: 'GHS',
      timezone: 'Africa/Accra',
      dateFormat: 'DD/MM/YYYY',
      timeFormat: '12h',
      allowNegativeInventory: false,
      lowStockAlert: true,
      lowStockThreshold: 10,
      enableLoyaltyProgram: false,
      enableTipping: false,
      isActive: true
    };

    const updatedConfig = await prisma.businessConfig.update({
      where: { id: businessConfig.id },
      data: resetData
    });

    return updatedConfig;
  }
}

module.exports = new BusinessService();