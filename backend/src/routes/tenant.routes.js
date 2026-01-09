const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const logoUpload = require('../middleware/logoUpload');
const tenantController = require('../controllers/tenant.controller');

// All routes require authentication
router.use(authenticate);

// Get tenant details
router.get('/', tenantController.getTenant);

// Update tenant details (ADMIN only)
router.put(
    '/',
    authorize('ADMIN', 'SUPER_ADMIN'),
    tenantController.updateTenant
);

// Upload tenant logo (ADMIN only)
router.post(
    '/logo',
    authorize('ADMIN', 'SUPER_ADMIN'),
    logoUpload.single('logo'),
    tenantController.uploadLogo
);

// Delete tenant logo (ADMIN only)
router.delete(
    '/logo',
    authorize('ADMIN', 'SUPER_ADMIN'),
    tenantController.deleteLogo
);

module.exports = router;
