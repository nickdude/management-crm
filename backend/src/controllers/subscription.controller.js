const prisma = require('../config/database');
const NotificationService = require('../services/notification.service');
const { getTenantLimits } = require('../utils/subscriptionLimits');

// ==================== PLAN MANAGEMENT (SUPER_ADMIN ONLY) ====================

// Get all subscription plans
exports.getPlans = async (req, res) => {
    try {
        const plans = await prisma.subscriptionPlan.findMany({
            orderBy: { price: 'asc' },
        });

        res.json({
            success: true,
            data: { plans },
        });
    } catch (error) {
        console.error('Get plans error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get subscription plans',
        });
    }
};

// Get active plans (for tenant registration/selection)
exports.getActivePlans = async (req, res) => {
    try {
        const plans = await prisma.subscriptionPlan.findMany({
            where: { isActive: true },
            orderBy: { price: 'asc' },
        });

        res.json({
            success: true,
            data: { plans },
        });
    } catch (error) {
        console.error('Get active plans error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get subscription plans',
        });
    }
};

// Get single plan
exports.getPlan = async (req, res) => {
    try {
        const { id } = req.params;

        const plan = await prisma.subscriptionPlan.findUnique({
            where: { id },
            include: {
                tenants: {
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        subscriptionStatus: true,
                        subscriptionStartDate: true,
                        subscriptionEndDate: true,
                    },
                },
            },
        });

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: 'Subscription plan not found',
            });
        }

        res.json({
            success: true,
            data: { plan },
        });
    } catch (error) {
        console.error('Get plan error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get subscription plan',
        });
    }
};

// Create subscription plan
exports.createPlan = async (req, res) => {
    try {
        const {
            name,
            slug,
            description,
            price,
            billingCycle,
            features,
            maxUsers,
            maxLeads,
            maxStorage,
            isActive,
            isPopular,
        } = req.body;

        // Check if slug already exists
        const existingPlan = await prisma.subscriptionPlan.findUnique({
            where: { slug },
        });

        if (existingPlan) {
            return res.status(400).json({
                success: false,
                message: 'Plan with this slug already exists',
            });
        }

        const plan = await prisma.subscriptionPlan.create({
            data: {
                name,
                slug,
                description,
                price: parseFloat(price),
                billingCycle,
                features: features || {},
                maxUsers: parseInt(maxUsers) || 5,
                maxLeads: parseInt(maxLeads) || 1000,
                maxStorage: parseInt(maxStorage) || 1024,
                isActive: isActive !== undefined ? isActive : true,
                isPopular: isPopular !== undefined ? isPopular : false,
            },
        });

        res.status(201).json({
            success: true,
            message: 'Subscription plan created successfully',
            data: { plan },
        });
    } catch (error) {
        console.error('Create plan error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create subscription plan',
        });
    }
};

// Update subscription plan
exports.updatePlan = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            name,
            slug,
            description,
            price,
            billingCycle,
            features,
            maxUsers,
            maxLeads,
            maxStorage,
            isActive,
            isPopular,
        } = req.body;

        // Check if plan exists
        const existingPlan = await prisma.subscriptionPlan.findUnique({
            where: { id },
        });

        if (!existingPlan) {
            return res.status(404).json({
                success: false,
                message: 'Subscription plan not found',
            });
        }

        // Check if slug is being changed and if it already exists
        if (slug && slug !== existingPlan.slug) {
            const slugExists = await prisma.subscriptionPlan.findUnique({
                where: { slug },
            });

            if (slugExists) {
                return res.status(400).json({
                    success: false,
                    message: 'Plan with this slug already exists',
                });
            }
        }

        const updateData = {};
        if (name !== undefined) updateData.name = name;
        if (slug !== undefined) updateData.slug = slug;
        if (description !== undefined) updateData.description = description;
        if (price !== undefined) updateData.price = parseFloat(price);
        if (billingCycle !== undefined) updateData.billingCycle = billingCycle;
        if (features !== undefined) updateData.features = features;
        if (maxUsers !== undefined) updateData.maxUsers = parseInt(maxUsers);
        if (maxLeads !== undefined) updateData.maxLeads = parseInt(maxLeads);
        if (maxStorage !== undefined) updateData.maxStorage = parseInt(maxStorage);
        if (isActive !== undefined) updateData.isActive = isActive;
        if (isPopular !== undefined) updateData.isPopular = isPopular;

        const plan = await prisma.subscriptionPlan.update({
            where: { id },
            data: updateData,
        });

        res.json({
            success: true,
            message: 'Subscription plan updated successfully',
            data: { plan },
        });
    } catch (error) {
        console.error('Update plan error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update subscription plan',
        });
    }
};

// Delete subscription plan
exports.deletePlan = async (req, res) => {
    try {
        const { id } = req.params;

        // Check if plan has active tenants
        const tenantsCount = await prisma.tenant.count({
            where: {
                subscriptionPlanId: id,
                subscriptionStatus: { in: ['ACTIVE', 'TRIAL'] },
            },
        });

        if (tenantsCount > 0) {
            return res.status(400).json({
                success: false,
                message: `Cannot delete plan. ${tenantsCount} tenant(s) are currently subscribed to this plan.`,
            });
        }

        await prisma.subscriptionPlan.delete({
            where: { id },
        });

        res.json({
            success: true,
            message: 'Subscription plan deleted successfully',
        });
    } catch (error) {
        console.error('Delete plan error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete subscription plan',
        });
    }
};

// ==================== TENANT SUBSCRIPTION MANAGEMENT ====================

// Get all tenants with subscription details (SUPER_ADMIN)
exports.getTenants = async (req, res) => {
    try {
        const { page = 1, limit = 20, status, search } = req.query;
        const skip = (page - 1) * limit;

        const where = {};

        if (status) {
            where.subscriptionStatus = status;
        }

        if (search) {
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { slug: { contains: search, mode: 'insensitive' } },
            ];
        }

        const [tenants, total] = await Promise.all([
            prisma.tenant.findMany({
                where,
                skip,
                take: parseInt(limit),
                orderBy: { createdAt: 'desc' },
                include: {
                    subscriptionPlan: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            price: true,
                            billingCycle: true,
                        },
                    },
                    _count: {
                        select: {
                            users: true,
                            leads: true,
                        },
                    },
                },
            }),
            prisma.tenant.count({ where }),
        ]);

        res.json({
            success: true,
            data: {
                tenants,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages: Math.ceil(total / limit),
                    totalCount: total,
                    perPage: parseInt(limit),
                },
            },
        });
    } catch (error) {
        console.error('Get tenants error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get tenants',
        });
    }
};

// Activate tenant with subscription plan
exports.activateTenant = async (req, res) => {
    try {
        const { tenantId } = req.params;
        const { subscriptionPlanId, durationMonths = 1 } = req.body;

        const tenant = await prisma.tenant.findUnique({
            where: { id: tenantId },
            include: { users: { where: { role: 'ADMIN' } } },
        });

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: 'Tenant not found',
            });
        }

        const plan = await prisma.subscriptionPlan.findUnique({
            where: { id: subscriptionPlanId },
        });

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: 'Subscription plan not found',
            });
        }

        const now = new Date();
        const endDate = new Date(now);
        endDate.setMonth(endDate.getMonth() + parseInt(durationMonths));

        const updatedTenant = await prisma.tenant.update({
            where: { id: tenantId },
            data: {
                isActive: true,
                subscriptionPlanId,
                subscriptionStartDate: now,
                subscriptionEndDate: endDate,
                subscriptionStatus: 'ACTIVE',
                trialEndsAt: null,
            },
            include: {
                subscriptionPlan: true,
            },
        });

        // Notify tenant admins
        if (tenant.users.length > 0) {
            for (const admin of tenant.users) {
                try {
                    await NotificationService.createNotification({
                        userId: admin.id,
                        tenantId,
                        type: 'SYSTEM',
                        category: 'SUBSCRIPTION',
                        title: 'Subscription Activated',
                        message: `Your subscription to ${plan.name} plan has been activated until ${endDate.toLocaleDateString()}.`,
                        actionUrl: '/settings/subscription',
                    });
                } catch (notifError) {
                    console.error('Failed to create notification for admin:', notifError.message);
                    // Don't fail the activation if notification creation fails
                }
            }
        }

        res.json({
            success: true,
            message: 'Tenant activated successfully',
            data: { tenant: updatedTenant },
        });
    } catch (error) {
        console.error('Activate tenant error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to activate tenant',
        });
    }
};

// Deactivate tenant
exports.deactivateTenant = async (req, res) => {
    try {
        const { tenantId } = req.params;
        const { reason } = req.body;

        const tenant = await prisma.tenant.findUnique({
            where: { id: tenantId },
            include: { users: { where: { role: 'ADMIN' } } },
        });

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: 'Tenant not found',
            });
        }

        const updatedTenant = await prisma.tenant.update({
            where: { id: tenantId },
            data: {
                isActive: false,
                subscriptionStatus: 'SUSPENDED',
            },
        });

        // Notify tenant admins
        if (tenant.users.length > 0) {
            for (const admin of tenant.users) {
                try {
                    await NotificationService.createNotification({
                        userId: admin.id,
                        tenantId,
                        type: 'SYSTEM',
                        category: 'SUBSCRIPTION',
                        title: 'Account Suspended',
                        message: reason || 'Your account has been suspended. Please contact support.',
                        actionUrl: '/settings/subscription',
                    });
                } catch (notifError) {
                    console.error('Failed to create notification for admin:', notifError.message);
                    // Don't fail the deactivation if notification creation fails
                }
            }
        }

        res.json({
            success: true,
            message: 'Tenant deactivated successfully',
            data: { tenant: updatedTenant },
        });
    } catch (error) {
        console.error('Deactivate tenant error:', error.message || error);
        res.status(500).json({
            success: false,
            message: 'Failed to deactivate tenant',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

// Extend tenant subscription
exports.extendSubscription = async (req, res) => {
    try {
        const { tenantId } = req.params;
        const { durationMonths = 1 } = req.body;

        const tenant = await prisma.tenant.findUnique({
            where: { id: tenantId },
            include: {
                subscriptionPlan: true,
                users: { where: { role: 'ADMIN' } },
            },
        });

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: 'Tenant not found',
            });
        }

        const currentEndDate = tenant.subscriptionEndDate || new Date();
        const newEndDate = new Date(currentEndDate);
        newEndDate.setMonth(newEndDate.getMonth() + parseInt(durationMonths));

        const updatedTenant = await prisma.tenant.update({
            where: { id: tenantId },
            data: {
                subscriptionEndDate: newEndDate,
                subscriptionStatus: 'ACTIVE',
                isActive: true,
            },
            include: {
                subscriptionPlan: true,
            },
        });

        // Notify tenant admins
        if (tenant.users.length > 0) {
            for (const admin of tenant.users) {
                try {
                    await NotificationService.createNotification({
                        userId: admin.id,
                        tenantId,
                        type: 'SYSTEM',
                        category: 'SUBSCRIPTION',
                        title: 'Subscription Extended',
                        message: `Your subscription has been extended until ${newEndDate.toLocaleDateString()}.`,
                        actionUrl: '/settings/subscription',
                    });
                } catch (notifError) {
                    console.error('Failed to create notification for admin:', notifError.message);
                    // Don't fail the extension if notification creation fails
                }
            }
        }

        res.json({
            success: true,
            message: 'Subscription extended successfully',
            data: { tenant: updatedTenant },
        });
    } catch (error) {
        console.error('Extend subscription error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to extend subscription',
        });
    }
};

// Get current tenant's subscription status
exports.getMySubscription = async (req, res) => {
    try {
        const tenantId = req.user.tenantId;

        const tenant = await prisma.tenant.findUnique({
            where: { id: tenantId },
            include: {
                subscriptionPlan: true,
            },
        });

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: 'Tenant not found',
            });
        }

        // Calculate days remaining
        let daysRemaining = null;
        if (tenant.subscriptionEndDate) {
            const now = new Date();
            const endDate = new Date(tenant.subscriptionEndDate);
            daysRemaining = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));
        }

        res.json({
            success: true,
            data: {
                subscription: {
                    plan: tenant.subscriptionPlan,
                    status: tenant.subscriptionStatus,
                    startDate: tenant.subscriptionStartDate,
                    endDate: tenant.subscriptionEndDate,
                    trialEndsAt: tenant.trialEndsAt,
                    daysRemaining,
                    isActive: tenant.isActive,
                },
            },
        });
    } catch (error) {
        console.error('Get my subscription error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get subscription details',
        });
    }
};

// Get current tenant's plan limits and usage
exports.getMyLimits = async (req, res) => {
    try {
        const tenantId = req.user.tenantId;

        const limitsData = await getTenantLimits(tenantId);

        if (!limitsData.success) {
            return res.status(404).json({
                success: false,
                message: limitsData.message || 'Failed to get plan limits',
            });
        }

        res.json({
            success: true,
            data: limitsData,
        });
    } catch (error) {
        console.error('Get my limits error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get plan limits',
        });
    }
};
