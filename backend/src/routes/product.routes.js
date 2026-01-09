const express = require('express');
const { authenticate } = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');
const productController = require('../controllers/product.controller');
const upload = require('../middleware/upload');

const router = express.Router();

router.use(authenticate);

router.get('/', checkPermission('products', 'read'), productController.getProducts);
router.post('/', checkPermission('products', 'create'), productController.createProduct);

// Import products from file (must be before /:id routes)
router.post('/import', checkPermission('products', 'create'), upload.single('file'), productController.importProducts);

router.get('/:id', checkPermission('products', 'read'), productController.getProduct);
router.put('/:id', checkPermission('products', 'update'), productController.updateProduct);
router.delete('/:id', checkPermission('products', 'delete'), productController.deleteProduct);

module.exports = router;
