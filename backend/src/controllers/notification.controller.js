const { PrismaClient } = require('@prisma/client');
const NotificationService = require('../services/notification.service');

const prisma = new PrismaClient();

exports.getNotifications = async (req, res) => {
    try {
        const userId = req.user.id;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;
        const unreadOnly = req.query.unreadOnly === 'true';

        const where = { userId };
        if (unreadOnly) {
            where.isRead = false;
        }

        const [notifications, total, unreadCount] = await Promise.all([
            prisma.notification.findMany({
                where,
                take: limit,
                skip: offset,
                orderBy: { createdAt: 'desc' }
            }),
            prisma.notification.count({ where }),
            prisma.notification.count({ where: { userId, isRead: false } })
        ]);

        res.json({
            data: {
                notifications,
                unreadCount,
                pagination: {
                    page,
                    limit,
                    total,
                    pages: Math.ceil(total / limit),
                },
            }
        });
    } catch (error) {
        console.error('Error fetching notifications:', error);
        res.status(500).json({ error: 'Failed to fetch notifications' });
    }
};

exports.getUnreadCount = async (req, res) => {
    try {
        const userId = req.user.id;
        const unreadCount = await NotificationService.getUnreadCount(userId);

        res.json({ unreadCount });
    } catch (error) {
        console.error('Error fetching unread count:', error);
        res.status(500).json({ error: 'Failed to fetch unread count' });
    }
};

exports.markAsRead = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const tenantId = req.user.tenantId;

        console.log(`[MARK AS READ] Attempting to mark notification ${id} as read for user ${userId} in tenant ${tenantId}`);

        const notification = await prisma.notification.findUnique({
            where: { id },
        });

        if (!notification) {
            console.log(`[MARK AS READ] Notification ${id} not found`);
            return res.status(403).json({ error: 'Notification not found' });
        }

        if (notification.userId !== userId) {
            console.log(`[MARK AS READ] Notification userId mismatch. Expected ${userId}, got ${notification.userId}`);
            return res.status(403).json({ error: 'Notification belongs to different user' });
        }

        if (notification.tenantId !== tenantId) {
            console.log(`[MARK AS READ] Notification tenantId mismatch. Expected ${tenantId}, got ${notification.tenantId}`);
            return res.status(403).json({ error: 'Notification belongs to different tenant' });
        }

        const updated = await NotificationService.markAsRead(id, userId);

        res.json({ notification: updated });
    } catch (error) {
        console.error('Error marking notification as read:', error);
        res.status(500).json({ error: 'Failed to mark notification as read' });
    }
};

exports.markAllAsRead = async (req, res) => {
    try {
        const userId = req.user.id;
        await NotificationService.markAllAsRead(userId);

        res.json({ message: 'All notifications marked as read' });
    } catch (error) {
        console.error('Error marking all notifications as read:', error);
        res.status(500).json({ error: 'Failed to mark all notifications as read' });
    }
};

exports.deleteNotification = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        const notification = await prisma.notification.findUnique({
            where: { id },
        });

        if (!notification || notification.userId !== userId) {
            return res.status(403).json({ error: 'Unauthorized' });
        }

        await NotificationService.deleteNotification(id);

        res.json({ message: 'Notification deleted' });
    } catch (error) {
        console.error('Error deleting notification:', error);
        res.status(500).json({ error: 'Failed to delete notification' });
    }
};

exports.clearAll = async (req, res) => {
    try {
        const userId = req.user.id;
        await NotificationService.clearAllNotifications(userId);

        res.json({ message: 'All notifications cleared' });
    } catch (error) {
        console.error('Error clearing all notifications:', error);
        res.status(500).json({ error: 'Failed to clear all notifications' });
    }
};
