const express = require('express');
const router = express.Router();
const customRoleController = require('../controllers/customRole.controller');
const { authenticate, authorize } = require('../middleware/auth');

// All routes require authentication
router.use(authenticate);

// Get available permissions (all authenticated users can see this)
router.get('/permissions', customRoleController.getAvailablePermissions);

// Admin and Manager only routes
router.get('/', authorize('ADMIN', 'MANAGER'), customRoleController.getRoles);

// User assignment route (must come before /:id routes)
router.post('/users/:userId/assign', authorize('ADMIN', 'MANAGER'), customRoleController.assignRoleToUser);

// Single role routes
router.get('/:id', authorize('ADMIN', 'MANAGER'), customRoleController.getRole);
router.put('/:id', authorize('ADMIN'), customRoleController.updateRole);
router.delete('/:id', authorize('ADMIN'), customRoleController.deleteRole);

// Create route
router.post('/', authorize('ADMIN'), customRoleController.createRole);

module.exports = router;
