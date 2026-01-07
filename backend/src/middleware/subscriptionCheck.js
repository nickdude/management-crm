const prisma = require('../config/database');

// Middleware to check subscription status for tenant users
const checkSubscription = async (req, res, next) => {
    try {
        // Skip check for super admin
        if (req.user && req.user.role === 'SUPER_ADMIN') {
            return next();
        }

        // Skip check if no tenant (shouldn't happen, but safe guard)
        if (!req.user || !req.user.tenantId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied: No tenant associated',
            });
        }

        // Get tenant subscription status
        const tenant = await prisma.tenant.findUnique({
            where: { id: req.user.tenantId },
            select: {
                id: true,
                name: true,
                isActive: true,
                subscriptionStatus: true,
                subscriptionEndDate: true,
                trialEndsAt: true,
            },
        });

        if (!tenant) {
            return res.status(403).json({
                success: false,
                message: 'Access denied: Tenant not found',
            });
        }

        // Check if tenant is active
        if (!tenant.isActive) {
            return res.status(403).json({
                success: false,
                message: 'Access denied: Your account has been suspended. Please contact support.',
                code: 'ACCOUNT_SUSPENDED',
            });
        }

        // Check subscription status
        if (tenant.subscriptionStatus === 'EXPIRED') {
            return res.status(403).json({
                success: false,
                message: 'Access denied: Your subscription has expired. Please renew to continue.',
                code: 'SUBSCRIPTION_EXPIRED',
            });
        }

        if (tenant.subscriptionStatus === 'CANCELLED') {
            return res.status(403).json({
                success: false,
                message: 'Access denied: Your subscription has been cancelled.',
                code: 'SUBSCRIPTION_CANCELLED',
            });
        }

        if (tenant.subscriptionStatus === 'SUSPENDED') {
            return res.status(403).json({
                success: false,
                message: 'Access denied: Your subscription has been suspended. Please contact support.',
                code: 'SUBSCRIPTION_SUSPENDED',
            });
        }

        // Check if subscription has expired (date check)
        if (tenant.subscriptionEndDate) {
            const now = new Date();
            const endDate = new Date(tenant.subscriptionEndDate);

            if (endDate < now) {
                // Auto-update status to EXPIRED
                await prisma.tenant.update({
                    where: { id: tenant.id },
                    data: {
                        subscriptionStatus: 'EXPIRED',
                        isActive: false,
                    },
                });

                return res.status(403).json({
                    success: false,
                    message: 'Access denied: Your subscription expired on ' + endDate.toLocaleDateString() + '. Please renew to continue.',
                    code: 'SUBSCRIPTION_EXPIRED',
                });
            }
        }

        // Check trial expiration
        if (tenant.subscriptionStatus === 'TRIAL' && tenant.trialEndsAt) {
            const now = new Date();
            const trialEndDate = new Date(tenant.trialEndsAt);

            if (trialEndDate < now) {
                // Auto-update status to EXPIRED
                await prisma.tenant.update({
                    where: { id: tenant.id },
                    data: {
                        subscriptionStatus: 'EXPIRED',
                        isActive: false,
                    },
                });

                return res.status(403).json({
                    success: false,
                    message: 'Access denied: Your trial period has ended. Please subscribe to continue.',
                    code: 'TRIAL_EXPIRED',
                });
            }
        }

        // Attach subscription info to request for downstream use
        req.subscription = {
            status: tenant.subscriptionStatus,
            endDate: tenant.subscriptionEndDate,
            trialEndsAt: tenant.trialEndsAt,
        };

        next();
    } catch (error) {
        console.error('Subscription check error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to verify subscription status',
        });
    }
};

module.exports = checkSubscription;
