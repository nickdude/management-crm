const express = require('express');
const quotationController = require('../controllers/quotation.controller');
const { authenticate } = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');

const router = express.Router();

// Apply authentication middleware
router.use(authenticate);

// Get all quotations
router.get('/', checkPermission('quotations', 'read'), quotationController.getQuotations);

// Create quotation
router.post('/', checkPermission('quotations', 'create'), quotationController.createQuotation);

// Get quotation by ID
router.get('/:id', checkPermission('quotations', 'read'), quotationController.getQuotation);

// Update quotation
router.put('/:id', checkPermission('quotations', 'update'), quotationController.updateQuotation);

// Update quotation status
router.patch('/:id/status', checkPermission('quotations', 'update'), quotationController.updateQuotationStatus);

// Delete quotation
router.delete('/:id', checkPermission('quotations', 'delete'), quotationController.deleteQuotation);

// Generate PDF
router.get('/:id/pdf', checkPermission('quotations', 'read'), quotationController.generatePDF);

module.exports = router;
