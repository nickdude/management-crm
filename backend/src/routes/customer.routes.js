const express = require('express');
const customerController = require('../controllers/customer.controller');
const { authenticate } = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');
const upload = require('../middleware/upload');

const router = express.Router();

// Apply authentication middleware
router.use(authenticate);

// Get all customers
router.get('/', checkPermission('customers', 'read'), customerController.getCustomers);

// Create customer
router.post('/', checkPermission('customers', 'create'), customerController.createCustomer);

// Import customers from file (must be before /:id routes to avoid conflict)
router.post('/import', checkPermission('customers', 'create'), upload.single('file'), customerController.importCustomers);

// Get customer by ID
router.get('/:id', checkPermission('customers', 'read'), customerController.getCustomer);

// Update customer
router.put('/:id', checkPermission('customers', 'update'), customerController.updateCustomer);

// Delete customer
router.delete('/:id', checkPermission('customers', 'delete'), customerController.deleteCustomer);

module.exports = router;
