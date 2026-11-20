const paystackService = require('../services/paystack.service');
const planTierService = require('../services/planTier.service');
const { successResponse, errorResponse } = require('../utils/response');

class SubscriptionController {
  /**
   * Get all available plan tiers with live pricing and discounts
   * GET /api/v1/subscription/tiers
   */
  async getPlanTiers(req, res) {
    try {
      const tiers = await planTierService.getAllTiers();
      return successResponse(res, 200, 'Subscription plan tiers retrieved successfully', {
        tiers,
      });
    } catch (error) {
      console.error('Get plan tiers error:', error);
      return errorResponse(res, 500, error.message || 'Failed to retrieve plan tiers');
    }
  }

  /**
   * Super Admin: Seed default plan tiers
   * POST /api/v1/subscription/tiers/seed
   */
  async seedPlanTiers(req, res) {
    try {
      const tiers = await planTierService.seedTiers();
      return successResponse(res, 200, 'Default plan tiers seeded successfully', { tiers });
    } catch (error) {
      console.error('Seed plan tiers error:', error);
      return errorResponse(res, 500, error.message || 'Failed to seed plan tiers');
    }
  }

  /**
   * Super Admin: Update subscription tier price, discount, or quotas
   * PATCH /api/v1/subscription/tiers/:code
   */
  async updatePlanTier(req, res) {
    try {
      const { code } = req.params;
      const updated = await planTierService.updateTier(code, req.body);
      return successResponse(res, 200, `Successfully updated ${updated.name} tier pricing & configuration`, {
        tier: updated,
      });
    } catch (error) {
      console.error('Update plan tier error:', error);
      return errorResponse(res, 400, error.message || 'Failed to update plan tier');
    }
  }

  /**
   * Initialize a Paystack transaction for plan upgrade
   * POST /api/v1/subscription/paystack/initialize
   */
  async initializePayment(req, res) {
    try {
      const { planTier, callbackUrl } = req.body;
      const user = req.user;
      const businessId = user.businessId || user.business?.id;

      if (!businessId) {
        return errorResponse(res, 400, 'User is not associated with an active company');
      }

      if (!planTier) {
        return errorResponse(res, 400, 'planTier is required (e.g. STARTER, PRO, ENTERPRISE)');
      }

      const email = user.email || 'customer@tallycloud.com';
      const businessName = user.business?.businessName || 'TallyCloud Customer';

      const result = await paystackService.initializeSubscription({
        email,
        planTier,
        businessId,
        businessName,
        callbackUrl,
      });

      return successResponse(res, 200, 'Paystack transaction initialized successfully', result);
    } catch (error) {
      console.error('Paystack initialize error:', error);
      return errorResponse(res, 500, error.message || 'Failed to initialize payment');
    }
  }

  /**
   * Verify transaction after customer completes payment
   * POST /api/v1/subscription/paystack/verify
   */
  async verifyPayment(req, res) {
    try {
      const { reference } = req.body;

      if (!reference) {
        return errorResponse(res, 400, 'Transaction reference is required');
      }

      const result = await paystackService.verifyTransaction(reference);

      if (!result.success) {
        return errorResponse(res, 400, result.message || 'Payment verification failed');
      }

      if (
        req.user.role?.name !== 'SUPER_ADMIN' &&
        result.business?.id &&
        req.user.businessId &&
        result.business.id !== req.user.businessId
      ) {
        return errorResponse(res, 403, 'Payment reference does not belong to your company');
      }

      return successResponse(
        res,
        200,
        `Payment confirmed! Company upgraded to ${result.planTier} tier.`,
        result
      );
    } catch (error) {
      console.error('Paystack verify error:', error);
      return errorResponse(res, 500, error.message || 'Payment verification failed');
    }
  }

  /**
   * Paystack Webhook Handler (Automated instant upgrade on payment)
   * POST /api/v1/subscription/paystack/webhook
   */
  async handleWebhook(req, res) {
    try {
      const signature = req.headers['x-paystack-signature'];
      const rawBody = req.rawBody || JSON.stringify(req.body);

      // Validate webhook signature
      const isValid = paystackService.verifyWebhookSignature(rawBody, signature);
      if (!isValid) {
        console.warn('[Paystack Webhook] Signature verification failed');
        return res.status(400).send('Invalid signature');
      }

      const event = req.body;
      const result = await paystackService.handleWebhookEvent(event);

      // Paystack expects a 200 OK response immediately
      return res.status(200).json({ status: 'success', result });
    } catch (error) {
      console.error('[Paystack Webhook Error]:', error);
      // Still return 200 to prevent Paystack from endlessly retrying on app errors
      return res.status(200).json({ status: 'error', message: error.message });
    }
  }
}

module.exports = new SubscriptionController();
