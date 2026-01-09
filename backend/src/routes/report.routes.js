const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');
const reportController = require('../controllers/report.controller');

// All report downloads require authentication; limit to admin/manager/superadmin
router.use(authenticate);

router.get('/leads.csv', checkPermission('reports', 'export'), reportController.exportLeads);
router.get('/opportunities.csv', checkPermission('reports', 'export'), reportController.exportOpportunities);
router.get('/tasks.csv', checkPermission('reports', 'export'), reportController.exportTasks);
router.get('/finance.csv', checkPermission('reports', 'export'), reportController.exportFinance);
router.get('/staff-performance.csv', checkPermission('reports', 'export'), reportController.exportStaffPerformance);

module.exports = router;
