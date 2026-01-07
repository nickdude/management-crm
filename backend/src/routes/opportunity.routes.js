const express = require('express');
const router = express.Router();
const opportunityController = require('../controllers/opportunity.controller');
const opportunityValidation = require('../middleware/opportunityValidation');
const { authenticate } = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');

// All routes require authentication
router.use(authenticate);

// Get all opportunities
router.get('/', checkPermission('opportunities', 'read'), opportunityController.getOpportunities);

// Get opportunity stats
router.get('/stats', checkPermission('opportunities', 'read'), opportunityController.getOpportunityStats);

// Get single opportunity
router.get('/:id', checkPermission('opportunities', 'read'), opportunityValidation.getById, opportunityController.getOpportunity);

// Create opportunity
router.post('/', checkPermission('opportunities', 'create'), opportunityValidation.create, opportunityController.createOpportunity);

// Update opportunity
router.put('/:id', checkPermission('opportunities', 'update'), opportunityValidation.update, opportunityController.updateOpportunity);

// Delete opportunity
router.delete('/:id', checkPermission('opportunities', 'delete'), opportunityValidation.delete, opportunityController.deleteOpportunity);

module.exports = router;
