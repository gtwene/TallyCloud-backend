const { AsyncLocalStorage } = require('async_hooks');

const tenantStorage = new AsyncLocalStorage();

/**
 * Run a callback within a tenant context
 * @param {Object} context - { businessId, userId, roleName, bypassTenant }
 * @param {Function} callback
 */
function runWithTenant(context, callback) {
  return tenantStorage.run(context, callback);
}

/**
 * Get the current tenant context
 * @returns {Object|null}
 */
function getTenantContext() {
  return tenantStorage.getStore() || null;
}

/**
 * Get the active businessId from context (null if none or bypassed)
 * @returns {String|null}
 */
function getCurrentBusinessId() {
  const ctx = tenantStorage.getStore();
  if (!ctx || ctx.bypassTenant) return null;
  return ctx.businessId || null;
}

module.exports = {
  tenantStorage,
  runWithTenant,
  getTenantContext,
  getCurrentBusinessId,
};
