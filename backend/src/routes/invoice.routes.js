const express = require('express');
const invoiceController = require('../controllers/invoice.controller');
const { authenticate } = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');

const router = express.Router();

// Apply authentication middleware
router.use(authenticate);

// Get all invoices
router.get('/', checkPermission('invoices', 'read'), invoiceController.getInvoices);

// Create invoice
router.post('/', checkPermission('invoices', 'create'), invoiceController.createInvoice);

// Get invoice by ID
router.get('/:id', checkPermission('invoices', 'read'), invoiceController.getInvoice);

// Update invoice
router.put('/:id', checkPermission('invoices', 'update'), invoiceController.updateInvoice);

// Record payment
router.post('/:id/payment', checkPermission('invoices', 'update'), invoiceController.recordPayment);

// Update invoice status
router.patch('/:id/status', checkPermission('invoices', 'update'), invoiceController.updateInvoiceStatus);

// Delete invoice
router.delete('/:id', checkPermission('invoices', 'delete'), invoiceController.deleteInvoice);

// Generate PDF
router.get('/:id/pdf', checkPermission('invoices', 'read'), invoiceController.generatePDF);

module.exports = router;
