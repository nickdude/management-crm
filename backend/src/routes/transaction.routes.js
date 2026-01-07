const express = require('express');
const { authenticate } = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');
const transactionController = require('../controllers/transaction.controller');

const router = express.Router();

// Apply authentication to all routes
router.use(authenticate);

// Transaction routes
router.get('/summary', checkPermission('transactions', 'read'), transactionController.getSummary);
router.get('/categories', checkPermission('transactions', 'read'), transactionController.getCategories);
router.get('/', checkPermission('transactions', 'read'), transactionController.getTransactions);
router.get('/:id', checkPermission('transactions', 'read'), transactionController.getTransaction);
router.post('/', checkPermission('transactions', 'create'), transactionController.createTransaction);
router.put('/:id', checkPermission('transactions', 'update'), transactionController.updateTransaction);
router.delete('/:id', checkPermission('transactions', 'delete'), transactionController.deleteTransaction);

module.exports = router;
