const express = require('express');
const router = express.Router();
const leadController = require('../controllers/lead.controller');
const { authenticate } = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');
const upload = require('../middleware/upload');
const {
    createLeadValidation,
    updateLeadValidation,
    getLeadValidation,
    deleteLeadValidation,
    convertLeadValidation,
    undoConvertLeadValidation
} = require('../middleware/leadValidation');

// All routes require authentication
router.use(authenticate);

// Get lead stats
router.get('/stats', checkPermission('leads', 'read'), leadController.getLeadStats);

// Import leads from file
router.post('/import', checkPermission('leads', 'create'), upload.single('file'), leadController.importLeads);

// CRUD operations
router.get('/', checkPermission('leads', 'read'), leadController.getLeads);
router.post('/:id/convert', checkPermission('leads', 'update'), convertLeadValidation, leadController.convertLeadToOpportunity);
router.post('/:id/undo-conversion', checkPermission('leads', 'update'), undoConvertLeadValidation, leadController.undoLeadConversion);
router.get('/:id', checkPermission('leads', 'read'), getLeadValidation, leadController.getLead);
router.post('/', checkPermission('leads', 'create'), createLeadValidation, leadController.createLead);
router.put('/:id', checkPermission('leads', 'update'), updateLeadValidation, leadController.updateLead);
router.delete('/:id', checkPermission('leads', 'delete'), deleteLeadValidation, leadController.deleteLead);

module.exports = router;
