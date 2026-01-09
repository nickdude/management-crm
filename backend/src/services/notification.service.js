const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

class NotificationService {
    static socketService = null;

    static setSocketService(socketService) {
        this.socketService = socketService;
    }

    /**
     * Create a notification for a user
     */
    static async createNotification(data) {
        try {
            console.log(`[NOTIFICATION CREATE] Creating notification for user ${data.userId} in tenant ${data.tenantId}`, {
                type: data.type,
                category: data.category,
                title: data.title
            });

            const notification = await prisma.notification.create({
                data: {
                    tenantId: data.tenantId,
                    userId: data.userId,
                    type: data.type,
                    category: data.category,
                    title: data.title,
                    message: data.message,
                    description: data.description,
                    relatedType: data.relatedType,
                    relatedId: data.relatedId,
                    actionUrl: data.actionUrl,
                },
                include: {
                    user: {
                        select: { id: true, email: true, firstName: true, lastName: true },
                    },
                },
            });

            console.log(`[NOTIFICATION CREATE] Notification created with ID: ${notification.id}`);

            // Emit real-time notification via Socket.io
            if (this.socketService && notification.userId) {
                console.log(`[SOCKET EMIT] Emitting notification to user ${notification.userId}`);
                this.socketService.notifyUser(notification.userId, {
                    id: notification.id,
                    type: notification.type,
                    category: notification.category,
                    title: notification.title,
                    message: notification.message,
                    description: notification.description,
                    relatedType: notification.relatedType,
                    relatedId: notification.relatedId,
                    actionUrl: notification.actionUrl,
                    isRead: notification.isRead,
                    createdAt: notification.createdAt
                });
            } else {
                console.warn(`[SOCKET EMIT] Cannot emit - socketService: ${!!this.socketService}, userId: ${notification.userId}`);
            }

            return notification;
        } catch (error) {
            console.error('Error creating notification:', error);
            throw error;
        }
    }

    /**
     * Create notification for tenant admin
     */
    static async createTenantAdminNotification(tenantId, data) {
        try {
            const admins = await prisma.user.findMany({
                where: {
                    tenantId,
                    role: 'ADMIN',
                },
                select: { id: true },
            });

            const notifications = await Promise.all(
                admins.map(admin =>
                    this.createNotification({
                        ...data,
                        tenantId,
                        userId: admin.id,
                    })
                )
            );

            return notifications;
        } catch (error) {
            console.error('Error creating tenant admin notification:', error);
            throw error;
        }
    }

    /**
     * Task assigned notification
     */
    static async notifyTaskAssigned(taskId, tenantId, assignedToId, createdByName, taskTitle) {
        try {
            // Notify assigned user
            if (assignedToId) {
                await this.createNotification({
                    tenantId,
                    userId: assignedToId,
                    type: 'TASK_ASSIGNED',
                    category: 'TASK',
                    title: 'New Task Assigned',
                    message: `${createdByName} assigned you a task: ${taskTitle}`,
                    description: `You have been assigned a new task. Click to view details.`,
                    relatedType: 'task',
                    relatedId: taskId,
                    actionUrl: `/tasks/${taskId}`,
                });
            }

            // Notify tenant admin
            await this.createTenantAdminNotification(tenantId, {
                type: 'TASK_ASSIGNED',
                category: 'TASK',
                title: 'Task Assigned',
                message: `A new task has been assigned: ${taskTitle}`,
                description: `Task assigned to ${createdByName}`,
                relatedType: 'task',
                relatedId: taskId,
                actionUrl: `/tasks/${taskId}`,
            });
        } catch (error) {
            console.error('Error sending task assigned notification:', error);
        }
    }

    /**
     * Lead assigned notification
     */
    static async notifyLeadAssigned(leadId, tenantId, assignedToId, createdByName, leadName) {
        try {
            // Notify assigned user
            if (assignedToId) {
                await this.createNotification({
                    tenantId,
                    userId: assignedToId,
                    type: 'LEAD_ASSIGNED',
                    category: 'LEAD',
                    title: 'New Lead Assigned',
                    message: `${createdByName} assigned you a lead: ${leadName}`,
                    description: `You have been assigned a new lead. Click to follow up.`,
                    relatedType: 'lead',
                    relatedId: leadId,
                    actionUrl: `/leads/${leadId}`,
                });
            }

            // Notify tenant admin
            await this.createTenantAdminNotification(tenantId, {
                type: 'LEAD_ASSIGNED',
                category: 'LEAD',
                title: 'Lead Assigned',
                message: `A new lead has been assigned: ${leadName}`,
                description: `Lead assigned to ${createdByName}`,
                relatedType: 'lead',
                relatedId: leadId,
                actionUrl: `/leads/${leadId}`,
            });
        } catch (error) {
            console.error('Error sending lead assigned notification:', error);
        }
    }

    /**
     * Opportunity assigned notification
     */
    static async notifyOpportunityAssigned(opportunityId, tenantId, assignedToId, createdByName, opportunityName, amount) {
        try {
            // Notify assigned user
            if (assignedToId) {
                await this.createNotification({
                    tenantId,
                    userId: assignedToId,
                    type: 'OPPORTUNITY_ASSIGNED',
                    category: 'OPPORTUNITY',
                    title: 'New Opportunity Assigned',
                    message: `${createdByName} assigned you an opportunity: ${opportunityName} (₹${amount})`,
                    description: `You have been assigned a new sales opportunity.`,
                    relatedType: 'opportunity',
                    relatedId: opportunityId,
                    actionUrl: `/opportunities/${opportunityId}`,
                });
            }

            // Notify tenant admin
            await this.createTenantAdminNotification(tenantId, {
                type: 'OPPORTUNITY_ASSIGNED',
                category: 'OPPORTUNITY',
                title: 'Opportunity Assigned',
                message: `A new opportunity assigned: ${opportunityName} (₹${amount})`,
                description: `Assigned to ${createdByName}`,
                relatedType: 'opportunity',
                relatedId: opportunityId,
                actionUrl: `/opportunities/${opportunityId}`,
            });
        } catch (error) {
            console.error('Error sending opportunity assigned notification:', error);
        }
    }

    /**
     * Lead status change notification (Won/Lost/Converted)
     */
    static async notifyLeadStatusChanged(leadId, tenantId, leadName, status) {
        try {
            const messages = {
                WON: { title: '🎉 Lead Won!', message: `Lead "${leadName}" has been marked as won` },
                LOST: { title: '❌ Lead Lost', message: `Lead "${leadName}" has been marked as lost` },
                INACTIVE: { title: '⏸️ Lead Inactive', message: `Lead "${leadName}" is now inactive` },
            };

            const { title, message } = messages[status] || { title: 'Lead Updated', message: `Lead "${leadName}" status changed` };

            await this.createTenantAdminNotification(tenantId, {
                type: status === 'WON' ? 'LEAD_WON' : status === 'LOST' ? 'LEAD_LOST' : 'LEAD_CONVERTED',
                category: 'LEAD',
                title,
                message,
                description: `Take action on this lead update.`,
                relatedType: 'lead',
                relatedId: leadId,
                actionUrl: `/leads/${leadId}`,
            });
        } catch (error) {
            console.error('Error sending lead status change notification:', error);
        }
    }

    /**
     * Opportunity status change notification (Won/Lost)
     */
    static async notifyOpportunityStatusChanged(opportunityId, tenantId, opportunityName, stage, amount) {
        try {
            const messages = {
                CLOSED_WON: {
                    title: '🎉 Opportunity Won!',
                    message: `Opportunity "${opportunityName}" (₹${amount}) has been won!`,
                },
                CLOSED_LOST: {
                    title: '❌ Opportunity Lost',
                    message: `Opportunity "${opportunityName}" (₹${amount}) has been lost`,
                },
            };

            const config = messages[stage];
            if (config) {
                await this.createTenantAdminNotification(tenantId, {
                    type: stage === 'CLOSED_WON' ? 'OPPORTUNITY_WON' : 'OPPORTUNITY_LOST',
                    category: 'OPPORTUNITY',
                    title: config.title,
                    message: config.message,
                    description: `${stage === 'CLOSED_WON' ? 'Congratulations!' : 'Review lost reason and follow up.'}`,
                    relatedType: 'opportunity',
                    relatedId: opportunityId,
                    actionUrl: `/opportunities/${opportunityId}`,
                });
            }
        } catch (error) {
            console.error('Error sending opportunity status change notification:', error);
        }
    }

    /**
     * Product CRUD notifications
     */
    static async notifyProductChanged(productId, tenantId, productName, action) {
        try {
            const messages = {
                CREATED: { title: '✨ New Product Added', message: `Product "${productName}" has been added to catalog` },
                UPDATED: { title: '📝 Product Updated', message: `Product "${productName}" has been updated` },
                DELETED: { title: '🗑️ Product Removed', message: `Product "${productName}" has been deleted` },
            };

            const { title, message } = messages[action] || { title: 'Product Changed', message: `Product "${productName}" has been modified` };

            await this.createTenantAdminNotification(tenantId, {
                type: 'PRODUCT_' + action,
                category: 'INVENTORY',
                title,
                message,
                description: `Check inventory updates.`,
                relatedType: 'product',
                relatedId: productId,
                actionUrl: `/products/${productId}`,
            });
        } catch (error) {
            console.error('Error sending product change notification:', error);
        }
    }

    /**
     * Stock alerts notification
     */
    static async notifyStockAlert(productId, tenantId, productName, currentStock, minStock, alertType) {
        try {
            const messages = {
                LOW: {
                    title: '⚠️ Low Stock Alert',
                    message: `Product "${productName}" stock is running low (${currentStock} units, minimum: ${minStock})`,
                },
                EXPIRED: {
                    title: '⏰ Stock Expiring Soon',
                    message: `Product "${productName}" batch is about to expire`,
                },
                DEAD: {
                    title: '💀 Dead Stock Alert',
                    message: `Product "${productName}" has no movement for 90 days`,
                },
            };

            const { title, message } = messages[alertType];

            await this.createTenantAdminNotification(tenantId, {
                type: 'STOCK_' + alertType,
                category: 'INVENTORY',
                title,
                message,
                description: `Take immediate inventory action.`,
                relatedType: 'product',
                relatedId: productId,
                actionUrl: `/products/${productId}`,
            });
        } catch (error) {
            console.error('Error sending stock alert notification:', error);
        }
    }

    /**
     * Mark notification as read
     */
    static async markAsRead(notificationId, userId) {
        try {
            const notification = await prisma.notification.update({
                where: { id: notificationId },
                data: {
                    isRead: true,
                    readAt: new Date(),
                },
            });

            // Emit socket event to update other connected clients
            if (this.socketService && userId) {
                this.socketService.notifyUser(userId, {
                    type: 'NOTIFICATION_READ',
                    notificationId: notification.id,
                    isRead: true,
                    readAt: notification.readAt
                });
            }

            return notification;
        } catch (error) {
            console.error('Error marking notification as read:', error);
            throw error;
        }
    }

    /**
     * Mark all notifications as read for a user
     */
    static async markAllAsRead(userId) {
        try {
            const result = await prisma.notification.updateMany({
                where: {
                    userId,
                    isRead: false,
                },
                data: {
                    isRead: true,
                    readAt: new Date(),
                },
            });

            // Emit socket event to update all connected clients
            if (this.socketService && userId) {
                this.socketService.notifyUser(userId, {
                    type: 'ALL_NOTIFICATIONS_READ',
                    userId: userId,
                    count: result.count
                });
            }

            return result;
        } catch (error) {
            console.error('Error marking all notifications as read:', error);
            throw error;
        }
    }

    /**
     * Delete notification
     */
    static async deleteNotification(notificationId) {
        try {
            await prisma.notification.delete({
                where: { id: notificationId },
            });
        } catch (error) {
            console.error('Error deleting notification:', error);
            throw error;
        }
    }

    /**
     * Clear all notifications for a user
     */
    static async clearAllNotifications(userId) {
        try {
            await prisma.notification.deleteMany({
                where: { userId },
            });
        } catch (error) {
            console.error('Error clearing all notifications:', error);
            throw error;
        }
    }

    /**
     * Get notifications for a user
     */
    static async getUserNotifications(userId, limit = 50, offset = 0) {
        try {
            const [notifications, total] = await Promise.all([
                prisma.notification.findMany({
                    where: { userId },
                    orderBy: { createdAt: 'desc' },
                    take: limit,
                    skip: offset,
                }),
                prisma.notification.count({ where: { userId } }),
            ]);

            const unreadCount = await prisma.notification.count({
                where: { userId, isRead: false },
            });

            return { notifications, total, unreadCount };
        } catch (error) {
            console.error('Error getting user notifications:', error);
            throw error;
        }
    }

    /**
     * Get unread notification count
     */
    static async getUnreadCount(userId) {
        try {
            const count = await prisma.notification.count({
                where: { userId, isRead: false },
            });
            return count;
        } catch (error) {
            console.error('Error getting unread count:', error);
            throw error;
        }
    }
}

module.exports = NotificationService;
