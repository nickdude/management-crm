const cron = require('node-cron');
const prisma = require('../config/database');
const NotificationService = require('../services/notification.service');

// Run every day at 9 AM
const scheduleSubscriptionNotifications = () => {
    cron.schedule('0 9 * * *', async () => {
        console.log('📅 Running subscription expiration check...');

        try {
            const now = new Date();
            const sevenDaysFromNow = new Date(now);
            sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);

            // Find tenants with subscriptions expiring within 7 days
            const expiringTenants = await prisma.tenant.findMany({
                where: {
                    subscriptionStatus: { in: ['ACTIVE', 'TRIAL'] },
                    subscriptionEndDate: {
                        gte: now,
                        lte: sevenDaysFromNow,
                    },
                },
                include: {
                    subscriptionPlan: {
                        select: { name: true, slug: true },
                    },
                    users: {
                        where: { role: { in: ['ADMIN', 'MANAGER'] } },
                        select: { id: true, email: true, firstName: true, lastName: true },
                    },
                },
            });

            console.log(`Found ${expiringTenants.length} tenants with expiring subscriptions`);

            for (const tenant of expiringTenants) {
                const daysRemaining = Math.ceil((new Date(tenant.subscriptionEndDate) - now) / (1000 * 60 * 60 * 24));

                // Check if we already sent notification today
                const today = new Date();
                today.setHours(0, 0, 0, 0);

                const todayNotifications = await prisma.notification.findMany({
                    where: {
                        tenantId: tenant.id,
                        category: 'SUBSCRIPTION',
                        createdAt: { gte: today },
                        message: { contains: 'subscription will expire' },
                    },
                });

                // Skip if already notified today
                if (todayNotifications.length > 0) {
                    console.log(`Already notified tenant ${tenant.name} today`);
                    continue;
                }

                // Check for previous unread notifications
                const previousUnreadNotifications = await prisma.notification.findMany({
                    where: {
                        tenantId: tenant.id,
                        category: 'SUBSCRIPTION',
                        message: { contains: 'subscription will expire' },
                        isRead: false,
                    },
                });

                // If there are unread notifications, send new one (re-notification)
                // Or if this is the first time (7 days before), send notification
                if (previousUnreadNotifications.length > 0 || daysRemaining <= 7) {
                    const message = daysRemaining === 1
                        ? `⚠️ Your subscription will expire tomorrow! Please renew to avoid service interruption.`
                        : `⚠️ Your subscription will expire in ${daysRemaining} days. Please renew your plan to continue using the service.`;

                    // Send notification to all admins and managers
                    for (const user of tenant.users) {
                        await NotificationService.createNotification({
                            userId: user.id,
                            tenantId: tenant.id,
                            type: 'SUBSCRIPTION_EXPIRY_WARNING',
                            category: 'SUBSCRIPTION',
                            title: 'Subscription Expiring Soon',
                            message,
                            actionUrl: '/settings/subscription',
                        });
                        console.log(`📧 Sent expiry notification to ${user.email} for tenant ${tenant.name}`);
                    }

                    // If user marks as read, it will show again tomorrow
                    console.log(`✅ Notified tenant ${tenant.name} - ${daysRemaining} days remaining`);
                }
            }

            // Check for expired subscriptions (auto-expire)
            const expiredTenants = await prisma.tenant.findMany({
                where: {
                    subscriptionStatus: { in: ['ACTIVE', 'TRIAL'] },
                    subscriptionEndDate: { lt: now },
                },
            });

            if (expiredTenants.length > 0) {
                console.log(`Found ${expiredTenants.length} expired subscriptions, marking as EXPIRED`);

                for (const tenant of expiredTenants) {
                    await prisma.tenant.update({
                        where: { id: tenant.id },
                        data: {
                            subscriptionStatus: 'EXPIRED',
                            isActive: false,
                        },
                    });

                    // Notify admins
                    const admins = await prisma.user.findMany({
                        where: {
                            tenantId: tenant.id,
                            role: { in: ['ADMIN', 'MANAGER'] },
                        },
                    });

                    for (const admin of admins) {
                        await NotificationService.createNotification({
                            userId: admin.id,
                            tenantId: tenant.id,
                            type: 'SUBSCRIPTION_EXPIRED',
                            category: 'SUBSCRIPTION',
                            title: '🚫 Subscription Expired',
                            message: 'Your subscription has expired. Please renew immediately to restore access.',
                            actionUrl: '/settings/subscription',
                        });
                    }

                    console.log(`❌ Expired subscription for tenant ${tenant.name}`);
                }
            }

            console.log('✅ Subscription check completed');
        } catch (error) {
            console.error('❌ Subscription check error:', error);
        }
    });

    console.log('📅 Subscription expiration scheduler initialized (runs daily at 9 AM)');
};

module.exports = { scheduleSubscriptionNotifications };
