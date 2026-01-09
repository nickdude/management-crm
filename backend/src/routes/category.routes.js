const express = require('express');
const { authenticate } = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');
const categoryController = require('../controllers/category.controller');

const router = express.Router();

router.use(authenticate);

router.get('/', checkPermission('categories', 'read'), categoryController.getCategories);
router.post('/', checkPermission('categories', 'create'), categoryController.createCategory);
router.get('/:id', checkPermission('categories', 'read'), categoryController.getCategory);
router.put('/:id', checkPermission('categories', 'update'), categoryController.updateCategory);
router.delete('/:id', checkPermission('categories', 'delete'), categoryController.deleteCategory);

module.exports = router;
