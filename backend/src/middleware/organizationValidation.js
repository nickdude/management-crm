const { body, query } = require('express-validator');
const { validate } = require('./validation');

const createDepartmentValidation = [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('description').optional().trim(),
    validate
];

const updateDepartmentValidation = [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('description').optional().trim(),
    validate
];

const createDesignationValidation = [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('description').optional().trim(),
    body('departmentId').optional().isUUID().withMessage('departmentId must be a valid UUID'),
    validate
];

const updateDesignationValidation = [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('description').optional().trim(),
    body('departmentId').optional().isUUID().withMessage('departmentId must be a valid UUID'),
    validate
];

const listDesignationsValidation = [
    query('departmentId').optional().isUUID().withMessage('departmentId must be a valid UUID'),
    validate
];

const createStaffValidation = [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
    body('firstName').trim().notEmpty().withMessage('First name is required'),
    body('lastName').trim().notEmpty().withMessage('Last name is required'),
    body('phone').optional().trim(),
    body('departmentId').optional().isUUID().withMessage('departmentId must be a valid UUID'),
    body('designationId').optional().isUUID().withMessage('designationId must be a valid UUID'),
    body('customRoleId').optional({ nullable: true }).isUUID().withMessage('customRoleId must be a valid UUID'),
    validate
];

const updateStaffValidation = [
    body('firstName').optional().trim().notEmpty().withMessage('First name cannot be empty'),
    body('lastName').optional().trim().notEmpty().withMessage('Last name cannot be empty'),
    body('phone').optional().trim(),
    body('departmentId').optional().isUUID().withMessage('departmentId must be a valid UUID'),
    body('designationId').optional().isUUID().withMessage('designationId must be a valid UUID'),
    body('customRoleId').optional({ nullable: true }).isUUID().withMessage('customRoleId must be a valid UUID'),
    body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
    validate
];

module.exports = {
    createDepartmentValidation,
    updateDepartmentValidation,
    createDesignationValidation,
    updateDesignationValidation,
    listDesignationsValidation,
    createStaffValidation,
    updateStaffValidation
};
