const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const orgValidation = require('../middleware/organizationValidation');
const orgController = require('../controllers/organization.controller');

// All routes require authentication
router.use(authenticate);

// Departments
router.get('/departments', orgController.listDepartments);
router.post(
    '/departments',
    authorize('ADMIN', 'SUPER_ADMIN'),
    orgValidation.createDepartmentValidation,
    orgController.createDepartment
);
router.put(
    '/departments/:id',
    authorize('ADMIN', 'SUPER_ADMIN'),
    orgValidation.updateDepartmentValidation,
    orgController.updateDepartment
);
router.delete(
    '/departments/:id',
    authorize('ADMIN', 'SUPER_ADMIN'),
    orgController.deleteDepartment
);

// Designations
router.get(
    '/designations',
    orgValidation.listDesignationsValidation,
    orgController.listDesignations
);
router.post(
    '/designations',
    authorize('ADMIN', 'SUPER_ADMIN'),
    orgValidation.createDesignationValidation,
    orgController.createDesignation
);
router.put(
    '/designations/:id',
    authorize('ADMIN', 'SUPER_ADMIN'),
    orgValidation.updateDesignationValidation,
    orgController.updateDesignation
);
router.delete(
    '/designations/:id',
    authorize('ADMIN', 'SUPER_ADMIN'),
    orgController.deleteDesignation
);

// Staff
router.get('/staff', authorize('ADMIN', 'SUPER_ADMIN'), orgController.listStaff);
router.get('/staff-for-assignment', orgController.getStaffForAssignment);
router.post(
    '/staff',
    authorize('ADMIN', 'SUPER_ADMIN'),
    orgValidation.createStaffValidation,
    orgController.createStaff
);
router.get('/staff/:id', authorize('ADMIN', 'SUPER_ADMIN'), orgController.getStaffById);
router.put(
    '/staff/:id',
    authorize('ADMIN', 'SUPER_ADMIN'),
    orgValidation.updateStaffValidation,
    orgController.updateStaff
);
router.delete('/staff/:id', authorize('ADMIN', 'SUPER_ADMIN'), orgController.deleteStaff);

module.exports = router;
