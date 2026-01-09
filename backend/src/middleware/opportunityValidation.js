const { body, param, validationResult } = require('express-validator');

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

const create = [
    body('name').notEmpty().withMessage('Name is required').trim(),
    body('amount').optional().isFloat({ min: 0 }).withMessage('Amount must be a positive number'),
    body('stage').optional().isIn(['QUALIFICATION', 'NEEDS_ANALYSIS', 'PROPOSAL', 'NEGOTIATION', 'CLOSED_WON', 'CLOSED_LOST']).withMessage('Invalid stage'),
    body('probability').optional().isInt({ min: 0, max: 100 }).withMessage('Probability must be between 0 and 100'),
    body('source').optional().isIn(['LEAD_CONVERSION', 'WEBSITE', 'REFERRAL', 'PARTNER', 'CAMPAIGN', 'COLD_CALL', 'OTHER']).withMessage('Invalid source'),
    body('type').optional().isIn(['NEW_BUSINESS', 'EXISTING_BUSINESS', 'RENEWAL', 'UPSELL']).withMessage('Invalid type'),
    body('priority').optional().isIn(['URGENT', 'HIGH', 'MEDIUM', 'LOW']).withMessage('Invalid priority'),
    body('contactEmail').optional({ checkFalsy: true }).isEmail().withMessage('Invalid email format'),
    body('tags').optional().isArray().withMessage('Tags must be an array'),
    body('tags.*').optional().isString().trim().notEmpty().withMessage('Each tag must be a non-empty string'),
    validate
];

const update = [
    param('id').isUUID().withMessage('Invalid opportunity ID'),
    body('name').optional().notEmpty().withMessage('Name cannot be empty').trim(),
    body('amount').optional().isFloat({ min: 0 }).withMessage('Amount must be a positive number'),
    body('stage').optional().isIn(['QUALIFICATION', 'NEEDS_ANALYSIS', 'PROPOSAL', 'NEGOTIATION', 'CLOSED_WON', 'CLOSED_LOST']).withMessage('Invalid stage'),
    body('probability').optional().isInt({ min: 0, max: 100 }).withMessage('Probability must be between 0 and 100'),
    body('source').optional().isIn(['LEAD_CONVERSION', 'WEBSITE', 'REFERRAL', 'PARTNER', 'CAMPAIGN', 'COLD_CALL', 'OTHER']).withMessage('Invalid source'),
    body('type').optional().isIn(['NEW_BUSINESS', 'EXISTING_BUSINESS', 'RENEWAL', 'UPSELL']).withMessage('Invalid type'),
    body('priority').optional().isIn(['URGENT', 'HIGH', 'MEDIUM', 'LOW']).withMessage('Invalid priority'),
    body('contactEmail').optional({ checkFalsy: true }).isEmail().withMessage('Invalid email format'),
    body('tags').optional().isArray().withMessage('Tags must be an array'),
    body('tags.*').optional().isString().trim().notEmpty().withMessage('Each tag must be a non-empty string'),
    validate
];

const getById = [
    param('id').isUUID().withMessage('Invalid opportunity ID'),
    validate
];

const deleteOpportunity = [
    param('id').isUUID().withMessage('Invalid opportunity ID'),
    validate
];

module.exports = {
    create,
    update,
    getById,
    delete: deleteOpportunity
};
