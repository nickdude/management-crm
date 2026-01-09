'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
    AlertCircle,
    Bell,
    CheckCircle2,
    Trash2,
    ArrowRight,
    Clock,
    Users,
    Target,
    Package,
    FileText,
    Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';

const categoryIcons = {
    TASK: <Checkbox className="h-4 w-4" />,
    LEAD: <Users className="h-4 w-4" />,
    OPPORTUNITY: <Target className="h-4 w-4" />,
    INVENTORY: <Package className="h-4 w-4" />,
    QUOTATION: <FileText className="h-4 w-4" />,
    INVOICE: <FileText className="h-4 w-4" />,
    PAYMENT: <Zap className="h-4 w-4" />,
    SYSTEM: <AlertCircle className="h-4 w-4" />,
};

const categoryColors = {
    TASK: 'bg-blue-100 text-blue-800',
    LEAD: 'bg-purple-100 text-purple-800',
    OPPORTUNITY: 'bg-green-100 text-green-800',
    INVENTORY: 'bg-orange-100 text-orange-800',
    QUOTATION: 'bg-indigo-100 text-indigo-800',
    INVOICE: 'bg-yellow-100 text-yellow-800',
    PAYMENT: 'bg-pink-100 text-pink-800',
    SYSTEM: 'bg-gray-100 text-gray-800',
};

export default function NotificationsPage() {
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedNotifications, setSelectedNotifications] = useState(new Set());
    const [unreadCount, setUnreadCount] = useState(0);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const limit = 20;

    useEffect(() => {
        fetchNotifications();
    }, [page]);

    // Listen for notification read events from socket to sync instantly
    useEffect(() => {
        const handleNotificationRead = (event) => {
            const { notificationId, readAt } = event.detail;
            setNotifications(prev =>
                prev.map(n =>
                    n.id === notificationId
                        ? { ...n, isRead: true, readAt }
                        : n
                )
            );
            setUnreadCount(prev => Math.max(0, prev - 1));
        };

        const handleAllNotificationsRead = (event) => {
            setNotifications(prev =>
                prev.map(n => ({ ...n, isRead: true, readAt: new Date().toISOString() }))
            );
            setUnreadCount(0);
        };

        window.addEventListener('notificationRead', handleNotificationRead);
        window.addEventListener('allNotificationsRead', handleAllNotificationsRead);

        return () => {
            window.removeEventListener('notificationRead', handleNotificationRead);
            window.removeEventListener('allNotificationsRead', handleAllNotificationsRead);
        };
    }, []);

    const fetchNotifications = async () => {
        try {
            setLoading(true);
            const response = await api.get(`/notifications?page=${page}&limit=${limit}`);
            setNotifications(response.data.notifications);
            setUnreadCount(response.data.unreadCount);
            setTotalPages(response.data.pagination.pages);
        } catch (error) {
            console.error('Error fetching notifications:', error);
            toast.error('Failed to fetch notifications');
        } finally {
            setLoading(false);
        }
    };

    const handleMarkAsRead = async (notificationId) => {
        try {
            await api.put(`/notifications/${notificationId}/read`);
            setNotifications(
                notifications.map(n =>
                    n.id === notificationId ? { ...n, isRead: true, readAt: new Date() } : n
                )
            );
            setUnreadCount(Math.max(0, unreadCount - 1));
            toast.success('Marked as read');
        } catch (error) {
            console.error('Error marking notification as read:', error);
            toast.error('Failed to mark as read');
        }
    };

    const handleMarkAllAsRead = async () => {
        try {
            await api.put('/notifications/read-all');
            setNotifications(
                notifications.map(n => ({ ...n, isRead: true, readAt: new Date() }))
            );
            setUnreadCount(0);
            toast.success('All notifications marked as read');
        } catch (error) {
            console.error('Error marking all as read:', error);
            toast.error('Failed to mark all as read');
        }
    };

    const handleDeleteNotification = async (notificationId) => {
        try {
            await api.delete(`/notifications/${notificationId}`);
            setNotifications(notifications.filter(n => n.id !== notificationId));
            toast.success('Notification deleted');
        } catch (error) {
            console.error('Error deleting notification:', error);
            toast.error('Failed to delete notification');
        }
    };

    const handleClearAll = async () => {
        if (!confirm('Are you sure you want to clear all notifications?')) return;

        try {
            await api.delete('/notifications/clear-all');
            setNotifications([]);
            setUnreadCount(0);
            toast.success('All notifications cleared');
        } catch (error) {
            console.error('Error clearing all notifications:', error);
            toast.error('Failed to clear all notifications');
        }
    };

    const handleSelectNotification = (notificationId) => {
        const newSelected = new Set(selectedNotifications);
        if (newSelected.has(notificationId)) {
            newSelected.delete(notificationId);
        } else {
            newSelected.add(notificationId);
        }
        setSelectedNotifications(newSelected);
    };

    const handleSelectAll = () => {
        if (selectedNotifications.size === notifications.length) {
            setSelectedNotifications(new Set());
        } else {
            setSelectedNotifications(new Set(notifications.map(n => n.id)));
        }
    };

    const handleDeleteSelected = async () => {
        if (selectedNotifications.size === 0) {
            toast.error('No notifications selected');
            return;
        }

        try {
            await Promise.all(
                Array.from(selectedNotifications).map(id => api.delete(`/notifications/${id}`))
            );
            setNotifications(notifications.filter(n => !selectedNotifications.has(n.id)));
            setSelectedNotifications(new Set());
            toast.success('Selected notifications deleted');
        } catch (error) {
            console.error('Error deleting selected:', error);
            toast.error('Failed to delete selected notifications');
        }
    };

    const formatTime = (dateString) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffInSeconds = Math.floor((now - date) / 1000);

        if (diffInSeconds < 60) return 'just now';
        if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
        if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
        if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;

        return date.toLocaleDateString('en-IN');
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold">Notifications</h1>
                    <p className="text-gray-600 mt-1">
                        {unreadCount > 0 ? `${unreadCount} unread notifications` : 'All caught up!'}
                    </p>
                </div>
                <div className="flex gap-2">
                    {unreadCount > 0 && (
                        <Button onClick={handleMarkAllAsRead} variant="outline">
                            <CheckCircle2 className="h-4 w-4 mr-2" />
                            Mark All as Read
                        </Button>
                    )}
                    {notifications.length > 0 && (
                        <Button onClick={handleClearAll} variant="destructive">
                            <Trash2 className="h-4 w-4 mr-2" />
                            Clear All
                        </Button>
                    )}
                </div>
            </div>

            {selectedNotifications.size > 0 && (
                <Card className="border-blue-200 bg-blue-50">
                    <CardContent className="pt-6 flex justify-between items-center">
                        <p className="text-sm font-medium">
                            {selectedNotifications.size} notification(s) selected
                        </p>
                        <Button
                            onClick={handleDeleteSelected}
                            variant="destructive"
                            size="sm"
                        >
                            Delete Selected
                        </Button>
                    </CardContent>
                </Card>
            )}

            {loading ? (
                <div className="text-center py-12">
                    <Bell className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                    <p className="text-gray-500">Loading notifications...</p>
                </div>
            ) : notifications.length === 0 ? (
                <Card>
                    <CardContent className="py-12 text-center">
                        <Bell className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                        <p className="text-gray-500 text-lg">No notifications yet</p>
                        <p className="text-gray-400 text-sm mt-1">You'll see notifications here when there's activity</p>
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-3">
                    <div className="flex items-center gap-2 mb-4">
                        <Checkbox
                            checked={selectedNotifications.size === notifications.length && notifications.length > 0}
                            onCheckedChange={handleSelectAll}
                        />
                        <span className="text-sm text-gray-600">Select all</span>
                    </div>

                    {notifications.map((notification) => (
                        <Card
                            key={notification.id}
                            className={`cursor-pointer transition-all ${notification.isRead
                                ? 'bg-white'
                                : 'bg-blue-50 border-blue-200'
                                } ${selectedNotifications.has(notification.id) ? 'ring-2 ring-blue-400' : ''}`}
                        >
                            <CardContent className="py-4 px-6">
                                <div className="flex gap-4">
                                    <Checkbox
                                        checked={selectedNotifications.has(notification.id)}
                                        onCheckedChange={() => handleSelectNotification(notification.id)}
                                        className="mt-1"
                                    />

                                    <div className="flex-1">
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <Badge className={categoryColors[notification.category]}>
                                                        {notification.category}
                                                    </Badge>
                                                    {!notification.isRead && (
                                                        <div className="h-2 w-2 bg-blue-600 rounded-full"></div>
                                                    )}
                                                </div>

                                                <Link href={notification.actionUrl || '#'}>
                                                    <h3 className="font-semibold text-gray-900 hover:text-blue-600 transition">
                                                        {notification.title}
                                                    </h3>
                                                </Link>

                                                <p className="text-sm text-gray-700 mt-1 line-clamp-2">
                                                    {notification.message}
                                                </p>

                                                {notification.description && (
                                                    <p className="text-xs text-gray-500 mt-2">
                                                        {notification.description}
                                                    </p>
                                                )}

                                                <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
                                                    <span className="flex items-center gap-1">
                                                        <Clock className="h-3 w-3" />
                                                        {formatTime(notification.createdAt)}
                                                    </span>
                                                    {notification.isRead && notification.readAt && (
                                                        <span className="flex items-center gap-1 text-green-600">
                                                            <CheckCircle2 className="h-3 w-3" />
                                                            Read {formatTime(notification.readAt)}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex gap-2">
                                                {notification.actionUrl && (
                                                    <Button
                                                        asChild
                                                        variant="ghost"
                                                        size="sm"
                                                        className="text-blue-600 hover:text-blue-700"
                                                    >
                                                        <Link href={notification.actionUrl}>
                                                            <ArrowRight className="h-4 w-4" />
                                                        </Link>
                                                    </Button>
                                                )}

                                                {!notification.isRead && (
                                                    <Button
                                                        onClick={() => handleMarkAsRead(notification.id)}
                                                        variant="ghost"
                                                        size="sm"
                                                    >
                                                        <CheckCircle2 className="h-4 w-4" />
                                                    </Button>
                                                )}

                                                <Button
                                                    onClick={() => handleDeleteNotification(notification.id)}
                                                    variant="ghost"
                                                    size="sm"
                                                    className="text-red-600 hover:text-red-700"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            {totalPages > 1 && (
                <div className="flex justify-between items-center mt-6">
                    <Button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                        variant="outline"
                    >
                        Previous
                    </Button>

                    <span className="text-sm text-gray-600">
                        Page {page} of {totalPages}
                    </span>

                    <Button
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                        variant="outline"
                    >
                        Next
                    </Button>
                </div>
            )}
        </div>
    );
}
