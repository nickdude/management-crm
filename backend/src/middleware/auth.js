const { verifyAccessToken } = require('../utils/jwt');
const prisma = require('../config/database');
const AppError = require('../utils/AppError');
const checkSubscription = require('./subscriptionCheck');

const authenticate = async (req, res, next) => {
    try {
        // Get token from header
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required. Please provide a valid token.'
            });
        }

        const token = authHeader.split(' ')[1];

        // Verify token
        const decoded = verifyAccessToken(token);

        if (!decoded) {
            return res.status(401).json({
                success: false,
                message: 'Invalid or expired token'
            });
        }

        // Get user from database
        const user = await prisma.user.findUnique({
            where: { id: decoded.userId },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                role: true,
                customRoleId: true,
                customRole: {
                    select: {
                        id: true,
                        name: true,
                        permissions: true,
                        isActive: true
                    }
                },
                isActive: true,
                tenantId: true,
                tenant: {
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        isActive: true,
                        subscriptionStatus: true,
                        subscriptionEndDate: true,
                        trialEndsAt: true
                    }
                }
            }
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'User not found'
            });
        }

        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: 'Your account has been deactivated'
            });
        }

        if (!user.tenant.isActive) {
            return res.status(403).json({
                success: false,
                message: 'Your organization account is inactive'
            });
        }

        // Attach user to request
        req.user = user;
        req.tenantId = user.tenantId;

        // Check subscription status (will skip for SUPER_ADMIN)
        return checkSubscription(req, res, next);
    } catch (error) {
        console.error('Authentication error:', error);
        return res.status(500).json({
            success: false,
            message: 'Authentication failed'
        });
    }
};

// Role-based authorization
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required'
            });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'You do not have permission to perform this action'
            });
        }

        next();
    };
};

module.exports = { authenticate, authorize };
