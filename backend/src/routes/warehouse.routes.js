const express = require('express');
const { authenticate } = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');
const warehouseController = require('../controllers/warehouse.controller');

const router = express.Router();

router.use(authenticate);

router.get('/', checkPermission('warehouses', 'read'), warehouseController.getWarehouses);
router.post('/', checkPermission('warehouses', 'create'), warehouseController.createWarehouse);
router.get('/:id', checkPermission('warehouses', 'read'), warehouseController.getWarehouse);
router.put('/:id', checkPermission('warehouses', 'update'), warehouseController.updateWarehouse);
router.delete('/:id', checkPermission('warehouses', 'delete'), warehouseController.deleteWarehouse);

module.exports = router;
