const prisma = require('../config/database');

/**
 * Check if tenant can create more leads based on subscription plan
 */
const checkLeadLimit = async (tenantId) => {
    try {
        const tenant = await prisma.tenant.findUnique({
            where: { id: tenantId },
            include: {
                subscriptionPlan: true,
            },
        });

        if (!tenant || !tenant.subscriptionPlan) {
            return {
                allowed: false,
                message: 'No active subscription plan found',
                currentCount: 0,
                limit: 0,
            };
        }

        // Count current leads
        const leadCount = await prisma.lead.count({
            where: { tenantId },
        });

        const limit = tenant.subscriptionPlan.maxLeads;
        const allowed = leadCount < limit;

        return {
            allowed,
            message: allowed
                ? `You can create more leads (${leadCount}/${limit})`
                : `Lead limit reached (${leadCount}/${limit}). Please upgrade your plan.`,
            currentCount: leadCount,
            limit,
        };
    } catch (error) {
        console.error('Check lead limit error:', error);
        return {
            allowed: false,
            message: 'Failed to check lead limit',
            currentCount: 0,
            limit: 0,
        };
    }
};

/**
 * Check if tenant can create more users based on subscription plan
 */
const checkUserLimit = async (tenantId) => {
    try {
        const tenant = await prisma.tenant.findUnique({
            where: { id: tenantId },
            include: {
                subscriptionPlan: true,
            },
        });

        if (!tenant || !tenant.subscriptionPlan) {
            return {
                allowed: false,
                message: 'No active subscription plan found',
                currentCount: 0,
                limit: 0,
            };
        }

        // Count current active users (excluding super admin)
        const userCount = await prisma.user.count({
            where: {
                tenantId,
                isActive: true,
                role: { not: 'SUPER_ADMIN' },
            },
        });

        const limit = tenant.subscriptionPlan.maxUsers;
        const allowed = userCount < limit;

        return {
            allowed,
            message: allowed
                ? `You can create more users (${userCount}/${limit})`
                : `User limit reached (${userCount}/${limit}). Please upgrade your plan.`,
            currentCount: userCount,
            limit,
        };
    } catch (error) {
        console.error('Check user limit error:', error);
        return {
            allowed: false,
            message: 'Failed to check user limit',
            currentCount: 0,
            limit: 0,
        };
    }
};

/**
 * Check if tenant's storage usage is within limits
 */
const checkStorageLimit = async (tenantId, additionalSizeBytes = 0) => {
    try {
        const tenant = await prisma.tenant.findUnique({
            where: { id: tenantId },
            include: {
                subscriptionPlan: true,
            },
        });

        if (!tenant || !tenant.subscriptionPlan) {
            return {
                allowed: false,
                message: 'No active subscription plan found',
                currentUsage: 0,
                limit: 0,
            };
        }

        // TODO: Implement actual storage calculation
        // For now, we'll assume 0 usage
        // In production, you'd sum up file sizes from your storage system
        const currentUsageBytes = 0;
        const additionalMB = (additionalSizeBytes / (1024 * 1024)).toFixed(2);
        const currentUsageMB = (currentUsageBytes / (1024 * 1024)).toFixed(2);
        const limitMB = tenant.subscriptionPlan.maxStorage;

        const totalUsageMB = parseFloat(currentUsageMB) + parseFloat(additionalMB);
        const allowed = totalUsageMB <= limitMB;

        return {
            allowed,
            message: allowed
                ? `Storage available (${totalUsageMB.toFixed(2)} MB / ${limitMB} MB)`
                : `Storage limit exceeded (${totalUsageMB.toFixed(2)} MB / ${limitMB} MB). Please upgrade your plan.`,
            currentUsage: parseFloat(currentUsageMB),
            limit: limitMB,
        };
    } catch (error) {
        console.error('Check storage limit error:', error);
        return {
            allowed: false,
            message: 'Failed to check storage limit',
            currentUsage: 0,
            limit: 0,
        };
    }
};

/**
 * Get tenant's plan limits and current usage
 */
const getTenantLimits = async (tenantId) => {
    try {
        const tenant = await prisma.tenant.findUnique({
            where: { id: tenantId },
            include: {
                subscriptionPlan: true,
            },
        });

        if (!tenant || !tenant.subscriptionPlan) {
            return {
                success: false,
                message: 'No active subscription plan found',
            };
        }

        const [leadCount, userCount] = await Promise.all([
            prisma.lead.count({ where: { tenantId } }),
            prisma.user.count({
                where: {
                    tenantId,
                    isActive: true,
                    role: { not: 'SUPER_ADMIN' },
                },
            }),
        ]);

        return {
            success: true,
            plan: {
                name: tenant.subscriptionPlan.name,
                maxLeads: tenant.subscriptionPlan.maxLeads,
                maxUsers: tenant.subscriptionPlan.maxUsers,
                maxStorage: tenant.subscriptionPlan.maxStorage,
            },
            usage: {
                leads: leadCount,
                users: userCount,
                storage: 0, // TODO: Implement actual storage tracking
            },
            limits: {
                leadsRemaining: Math.max(0, tenant.subscriptionPlan.maxLeads - leadCount),
                usersRemaining: Math.max(0, tenant.subscriptionPlan.maxUsers - userCount),
                storageRemaining: tenant.subscriptionPlan.maxStorage, // TODO: Calculate actual remaining
            },
        };
    } catch (error) {
        console.error('Get tenant limits error:', error);
        return {
            success: false,
            message: 'Failed to get tenant limits',
        };
    }
};

module.exports = {
    checkLeadLimit,
    checkUserLimit,
    checkStorageLimit,
    getTenantLimits,
};
