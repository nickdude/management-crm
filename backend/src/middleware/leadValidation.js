const { body, param, query, validationResult } = require('express-validator');

const validate = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Validation failed',
            errors: errors.array()
        });
    }
    next();
};

const createLeadValidation = [
    body('firstName').trim().notEmpty().withMessage('First name is required'),
    body('lastName').trim().notEmpty().withMessage('Last name is required'),
    body('phone').trim().notEmpty().withMessage('Phone is required'),
    body('email').optional().isEmail().withMessage('Invalid email'),
    body('source').isIn(['WEBSITE', 'FACEBOOK', 'GOOGLE_ADS', 'WHATSAPP', 'REFERRAL', 'MANUAL', 'IMPORT', 'API']).withMessage('Invalid source'),
    body('priority').optional().isIn(['HOT', 'WARM', 'COLD', 'LOW', 'MEDIUM', 'HIGH']).withMessage('Invalid priority'),
    body('status').optional().isIn(['NEW', 'CONTACTED', 'QUALIFIED', 'NEGOTIATION', 'WON', 'LOST', 'INACTIVE']).withMessage('Invalid status'),
    body('tags').optional().isArray().withMessage('Tags must be an array'),
    body('tags.*').optional().isString().trim().notEmpty().withMessage('Each tag must be a non-empty string'),
    validate
];

const updateLeadValidation = [
    param('id').isUUID().withMessage('Invalid lead ID'),
    body('firstName').optional().trim().notEmpty().withMessage('First name cannot be empty'),
    body('lastName').optional().trim().notEmpty().withMessage('Last name cannot be empty'),
    body('email').optional().isEmail().withMessage('Invalid email'),
    body('priority').optional().isIn(['HOT', 'WARM', 'COLD', 'LOW', 'MEDIUM', 'HIGH']).withMessage('Invalid priority'),
    body('status').optional().isIn(['NEW', 'CONTACTED', 'QUALIFIED', 'NEGOTIATION', 'WON', 'LOST', 'INACTIVE']).withMessage('Invalid status'),
    body('tags').optional().isArray().withMessage('Tags must be an array'),
    body('tags.*').optional().isString().trim().notEmpty().withMessage('Each tag must be a non-empty string'),
    validate
];

const getLeadValidation = [
    param('id').isUUID().withMessage('Invalid lead ID'),
    validate
];

const deleteLeadValidation = [
    param('id').isUUID().withMessage('Invalid lead ID'),
    validate
];

const convertLeadValidation = [
    param('id').isUUID().withMessage('Invalid lead ID'),
    validate
];

const undoConvertLeadValidation = [
    param('id').isUUID().withMessage('Invalid lead ID'),
    validate
];

module.exports = {
    createLeadValidation,
    updateLeadValidation,
    getLeadValidation,
    deleteLeadValidation,
    convertLeadValidation,
    undoConvertLeadValidation
};
