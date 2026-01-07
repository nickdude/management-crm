const express = require('express');
const router = express.Router();
const taskController = require('../controllers/task.controller');
const { authenticate } = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');

// All task routes require auth
router.use(authenticate);

router.get('/stats', checkPermission('tasks', 'read'), taskController.getTaskStats);
router.get('/', checkPermission('tasks', 'read'), taskController.getTasks);
router.get('/:id', checkPermission('tasks', 'read'), taskController.getTask);
router.post('/', checkPermission('tasks', 'create'), taskController.createTask);
router.put('/:id', checkPermission('tasks', 'update'), taskController.updateTask);
router.delete('/:id', checkPermission('tasks', 'delete'), taskController.deleteTask);

module.exports = router;
