const express = require('express');
const router = express.Router();
const subscriptionController = require('../controllers/subscription.controller');
const { authenticate, authorize } = require('../middleware/auth');

// ==================== PLAN ROUTES (PUBLIC & SUPER_ADMIN) ====================

// Get active plans (public for tenant registration)
router.get('/plans/active', subscriptionController.getActivePlans);

// Get all plans (super admin only)
router.get(
    '/plans',
    authenticate,
    authorize('SUPER_ADMIN'),
    subscriptionController.getPlans
);

// Get single plan
router.get(
    '/plans/:id',
    authenticate,
    authorize('SUPER_ADMIN'),
    subscriptionController.getPlan
);

// Create plan
router.post(
    '/plans',
    authenticate,
    authorize('SUPER_ADMIN'),
    subscriptionController.createPlan
);

// Update plan
router.put(
    '/plans/:id',
    authenticate,
    authorize('SUPER_ADMIN'),
    subscriptionController.updatePlan
);

// Delete plan
router.delete(
    '/plans/:id',
    authenticate,
    authorize('SUPER_ADMIN'),
    subscriptionController.deletePlan
);

// ==================== TENANT MANAGEMENT ROUTES (SUPER_ADMIN) ====================

// Get all tenants with subscription details
router.get(
    '/tenants',
    authenticate,
    authorize('SUPER_ADMIN'),
    subscriptionController.getTenants
);

// Activate tenant with subscription
router.post(
    '/tenants/:tenantId/activate',
    authenticate,
    authorize('SUPER_ADMIN'),
    subscriptionController.activateTenant
);

// Deactivate tenant
router.post(
    '/tenants/:tenantId/deactivate',
    authenticate,
    authorize('SUPER_ADMIN'),
    subscriptionController.deactivateTenant
);

// Extend tenant subscription
router.post(
    '/tenants/:tenantId/extend',
    authenticate,
    authorize('SUPER_ADMIN'),
    subscriptionController.extendSubscription
);

// ==================== TENANT SELF-SERVICE ROUTES ====================

// Get my subscription (tenant admin/manager/staff)
router.get(
    '/my-subscription',
    authenticate,
    subscriptionController.getMySubscription
);

// Get my plan usage and limits (tenant admin/manager/staff)
router.get(
    '/my-limits',
    authenticate,
    subscriptionController.getMyLimits
);

module.exports = router;
