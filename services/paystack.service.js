const crypto = require('crypto');
const businessService = require('./business.service');
const planTierService = require('./planTier.service');
const notificationService = require('./notification.service');
const { PLAN_TIERS } = require('../utils/planConfig');

class PaystackService {
  constructor() {
    this.secretKey = process.env.PAYSTACK_SECRET_KEY || '';
    this.publicKey = process.env.PAYSTACK_PUBLIC_KEY || '';
    this.baseUrl = 'https://api.paystack.co';
  }

  getSecretKey() {
    return process.env.PAYSTACK_SECRET_KEY || this.secretKey;
  }

  getPublicKey() {
    return process.env.PAYSTACK_PUBLIC_KEY || this.publicKey;
  }

  /**
   * Initialize a Paystack transaction for subscription upgrade
   */
  async initializeSubscription({ email, planTier, businessId, businessName, callbackUrl }) {
    const secretKey = this.getSecretKey();
    if (!secretKey) {
      throw new Error('PAYSTACK_SECRET_KEY is not configured on the server');
    }

    const plan = await planTierService.getTierByCode(planTier);
    const chargeAmount = plan.effectivePrice !== undefined ? Number(plan.effectivePrice) : Number(plan.price);
    if (chargeAmount <= 0) {
      throw new Error(`Invalid plan tier selected: ${planTier}`);
    }

    // Paystack amount is in kobo / pesewas (1 GHS = 100 pesewas)
    const amountInSubunits = Math.round(chargeAmount * 100);

    const payload = {
      email,
      amount: amountInSubunits,
      currency: plan.currency || 'GHS',
      channels: ['card', 'mobile_money'],
      metadata: {
        businessId,
        businessName,
        planTier: plan.code,
        planName: plan.name,
        priceGHS: chargeAmount,
        originalPrice: Number(plan.price),
        discountApplied: Boolean(plan.hasDiscount),
        type: 'SUBSCRIPTION_UPGRADE',
      },
    };

    if (callbackUrl) {
      payload.callback_url = callbackUrl;
    }

    const response = await fetch(`${this.baseUrl}/transaction/initialize`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok || !data.status) {
      throw new Error(data.message || 'Failed to initialize Paystack transaction');
    }

    return {
      authorizationUrl: data.data.authorization_url,
      accessCode: data.data.access_code,
      reference: data.data.reference,
      publicKey: this.getPublicKey(),
      planTier: plan.code,
      planName: plan.name,
      amount: plan.price,
      currency: plan.currency || 'GHS',
    };
  }

  /**
   * Verify a transaction by reference directly with Paystack API
   */
  async verifyTransaction(reference) {
    const secretKey = this.getSecretKey();
    if (!secretKey) {
      throw new Error('PAYSTACK_SECRET_KEY is not configured on the server');
    }

    const response = await fetch(`${this.baseUrl}/transaction/verify/${encodeURIComponent(reference)}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();

    if (!response.ok || !data.status) {
      throw new Error(data.message || 'Failed to verify transaction with Paystack');
    }

    const tx = data.data;

    if (tx.status !== 'success') {
      return {
        success: false,
        status: tx.status,
        message: tx.gateway_response || 'Payment was not successful',
      };
    }

    const metadata = tx.metadata || {};
    const businessId = metadata.businessId;
    const planTier = metadata.planTier;

    if (!businessId || !planTier) {
      throw new Error('Transaction metadata is missing businessId or planTier');
    }

    // Automatically upgrade the business plan in the database
    const updatedBusiness = await businessService.updateBusinessPlan(businessId, {
      planTier,
      subscriptionStatus: 'ACTIVE',
      applyTierDefaults: true,
    });

    // Notify business admins & platform Super Admins via SMS and Email
    notificationService
      .notifySubscriptionUpgraded({
        business: updatedBusiness,
        planTier,
        amountPaid: tx.amount / 100,
        currency: tx.currency,
        reference: tx.reference,
      })
      .catch((err) => console.error('Subscription notification error:', err));

    return {
      success: true,
      status: 'success',
      reference: tx.reference,
      planTier,
      amountPaid: tx.amount / 100,
      currency: tx.currency,
      channel: tx.channel,
      paidAt: tx.paid_at,
      business: updatedBusiness,
    };
  }

  /**
   * Validate Paystack Webhook Signature
   */
  verifyWebhookSignature(rawBody, signature) {
    const secretKey = this.getSecretKey();
    if (!secretKey || !signature) return false;

    try {
      const hash = crypto
        .createHmac('sha512', secretKey)
        .update(rawBody)
        .digest('hex');

      return hash === signature;
    } catch (err) {
      console.error('Error verifying webhook signature:', err);
      return false;
    }
  }

  /**
   * Handle Webhook Event (charge.success)
   */
  async handleWebhookEvent(event) {
    if (event.event !== 'charge.success') {
      return { processed: false, reason: `Ignored event: ${event.event}` };
    }

    const tx = event.data;
    if (tx.status !== 'success') {
      return { processed: false, reason: 'Transaction not successful' };
    }

    const metadata = tx.metadata || {};
    const businessId = metadata.businessId;
    const planTier = metadata.planTier;

    if (!businessId || !planTier) {
      return { processed: false, reason: 'Missing businessId or planTier in metadata' };
    }

    console.log(`[Paystack Webhook] Automatically upgrading business ${businessId} to plan ${planTier}`);

    const updatedBusiness = await businessService.updateBusinessPlan(businessId, {
      planTier,
      subscriptionStatus: 'ACTIVE',
      applyTierDefaults: true,
    });

    return {
      processed: true,
      reference: tx.reference,
      businessId,
      planTier,
      updatedBusiness,
    };
  }
}

module.exports = new PaystackService();
