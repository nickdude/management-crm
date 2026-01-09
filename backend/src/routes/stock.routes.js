const express = require('express');
const { authenticate } = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');
const stockController = require('../controllers/stock.controller');

const router = express.Router();

router.use(authenticate);

router.get('/', checkPermission('products', 'read'), stockController.getStocks);
router.post('/adjust', checkPermission('products', 'update'), stockController.adjustStock);

module.exports = router;
