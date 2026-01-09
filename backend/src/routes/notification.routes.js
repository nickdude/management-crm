const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const notificationController = require('../controllers/notification.controller');

// All routes require authentication
router.use(authenticate);

// Get notifications for current user
router.get('/', notificationController.getNotifications);

// Get unread count
router.get('/unread-count', notificationController.getUnreadCount);

// Mark all as read
router.put('/read-all', notificationController.markAllAsRead);

// Mark notification as read
router.put('/:id/read', notificationController.markAsRead);

// Clear all notifications (must come before /:id)
router.delete('/clear-all', notificationController.clearAll);

// Delete single notification
router.delete('/:id', notificationController.deleteNotification);

module.exports = router;
