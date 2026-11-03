const prisma = require('../config/database');

class PaymentMethodService {
  /**
   * Create a new payment method
   * @param {Object} paymentMethodData - Payment method data
   * @returns {Object} Created payment method
   */
  async createPaymentMethod(paymentMethodData) {
    const { name, description, icon, isActive = true, sortOrder = 0, requiresReference = false, config } = paymentMethodData;

    // Check if payment method name already exists
    const existingPaymentMethod = await prisma.paymentMethod.findUnique({
      where: { name }
    });

    if (existingPaymentMethod) {
      throw new Error('Payment method name already exists');
    }

    // Create payment method
    const paymentMethod = await prisma.paymentMethod.create({
      data: {
        name,
        description,
        icon,
        isActive,
        sortOrder,
        requiresReference,
        config
      }
    });

    return paymentMethod;
  }

  /**
   * Get all payment methods
   * @param {Boolean} includeInactive - Include inactive payment methods
   * @returns {Array} Payment methods
   */
  async getAllPaymentMethods(includeInactive = false) {
    const where = {};

    if (!includeInactive) {
      where.isActive = true;
    }

    const paymentMethods = await prisma.paymentMethod.findMany({
      where,
      orderBy: [
        { sortOrder: 'asc' },
        { name: 'asc' }
      ]
    });

    return paymentMethods;
  }

  /**
   * Get payment method by ID
   * @param {String} paymentMethodId - Payment method ID
   * @returns {Object} Payment method
   */
  async getPaymentMethodById(paymentMethodId) {
    const paymentMethod = await prisma.paymentMethod.findUnique({
      where: { id: paymentMethodId }
    });

    if (!paymentMethod) {
      throw new Error('Payment method not found');
    }

    return paymentMethod;
  }

  /**
   * Update payment method
   * @param {String} paymentMethodId - Payment method ID
   * @param {Object} updateData - Data to update
   * @returns {Object} Updated payment method
   */
  async updatePaymentMethod(paymentMethodId, updateData) {
    // Check if payment method exists
    const paymentMethod = await prisma.paymentMethod.findUnique({
      where: { id: paymentMethodId }
    });

    if (!paymentMethod) {
      throw new Error('Payment method not found');
    }

    // If updating name, check for duplicates
    if (updateData.name && updateData.name !== paymentMethod.name) {
      const existingPaymentMethod = await prisma.paymentMethod.findUnique({
        where: { name: updateData.name }
      });

      if (existingPaymentMethod) {
        throw new Error('Payment method name already exists');
      }
    }

    // Update payment method
    const updatedPaymentMethod = await prisma.paymentMethod.update({
      where: { id: paymentMethodId },
      data: updateData
    });

    return updatedPaymentMethod;
  }

  /**
   * Delete payment method
   * @param {String} paymentMethodId - Payment method ID
   * @returns {Boolean} Success status
   */
  async deletePaymentMethod(paymentMethodId) {
    // Check if payment method exists
    const paymentMethod = await prisma.paymentMethod.findUnique({
      where: { id: paymentMethodId }
    });

    if (!paymentMethod) {
      throw new Error('Payment method not found');
    }

    // Check if payment method is used in any payments
    const paymentCount = await prisma.payment.count({
      where: { paymentMethodId }
    });

    if (paymentCount > 0) {
      throw new Error(`Cannot delete payment method. It has been used in ${paymentCount} transaction(s)`);
    }

    // Delete payment method
    await prisma.paymentMethod.delete({
      where: { id: paymentMethodId }
    });

    return true;
  }

  /**
   * Get common payment method templates
   * @returns {Array} Payment method templates
   */
  getPaymentMethodTemplates() {
    return [
      {
        name: 'CASH',
        description: 'Cash payment',
        icon: '💵',
        requiresReference: false,
        config: {}
      },
      {
        name: 'CARD',
        description: 'Card payment (Debit/Credit)',
        icon: '💳',
        requiresReference: false,
        config: {
          acceptedCards: ['Visa', 'Mastercard', 'Verve']
        }
      },
      {
        name: 'MOBILE_MONEY',
        description: 'Mobile money payment',
        icon: '📱',
        requiresReference: true,
        config: {
          providers: ['MTN', 'Vodafone', 'AirtelTigo']
        }
      },
      {
        name: 'BOLT',
        description: 'Bolt / Bolt Food',
        icon: '⚡',
        requiresReference: false,
        config: {}
      },
      {
        name: 'BANK_TRANSFER',
        description: 'Bank transfer',
        icon: '🏦',
        requiresReference: true,
        config: {}
      },
      {
        name: 'CHEQUE',
        description: 'Cheque payment',
        icon: '📝',
        requiresReference: true,
        config: {}
      },
      {
        name: 'DIGITAL_WALLET',
        description: 'Digital wallet (PayPal, etc.)',
        icon: '💰',
        requiresReference: true,
        config: {}
      },
      {
        name: 'GIFT_CARD',
        description: 'Gift card/voucher',
        icon: '🎁',
        requiresReference: true,
        config: {}
      }
    ];
  }
}

module.exports = new PaymentMethodService();