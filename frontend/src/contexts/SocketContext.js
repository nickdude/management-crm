'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export function SocketProvider({ children }) {
    const { user } = useAuth();
    const [socket, setSocket] = useState(null);
    const [isConnected, setIsConnected] = useState(false);
    const [notifications, setNotifications] = useState([]);

    useEffect(() => {
        if (!user?.id) return;

        // Connect to socket server
        const newSocket = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5001', {
            auth: {
                userId: user.id,
                tenantId: user.tenantId
            },
            reconnection: true,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 5000,
            reconnectionAttempts: 5
        });

        newSocket.on('connect', () => {
            console.log('✅ Socket connected:', newSocket.id);
            console.log('✅ Socket URL:', process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5001');
            setIsConnected(true);

            // Join with user ID
            console.log(`[SOCKET] Joining as user: ${user.id}`);
            newSocket.emit('join', user.id);
        });

        newSocket.on('joined', (data) => {
            console.log('👤 Joined as user:', data.userId);
        });

        newSocket.on('notification', (notification) => {
            console.log('🔔 New notification received:', notification);
            if (!notification.id) {
                console.warn('⚠️ Notification received without ID:', notification);
            }
            setNotifications(prev => [notification, ...prev]);

            // Dispatch custom event for other listeners
            window.dispatchEvent(new CustomEvent('newNotification', { detail: notification }));
        });

        // Handle single notification marked as read
        newSocket.on('notification_read', (data) => {
            console.log('✅ Notification marked as read:', data.notificationId);
            setNotifications(prev =>
                prev.map(n =>
                    n.id === data.notificationId
                        ? { ...n, isRead: true, readAt: data.readAt }
                        : n
                )
            );

            // Dispatch custom event for other listeners
            window.dispatchEvent(new CustomEvent('notificationRead', { detail: data }));
        });

        // Handle all notifications marked as read
        newSocket.on('all_notifications_read', (data) => {
            console.log('✅ All notifications marked as read for user:', data.userId);
            setNotifications(prev =>
                prev.map(n => ({ ...n, isRead: true, readAt: new Date().toISOString() }))
            );

            // Dispatch custom event for other listeners
            window.dispatchEvent(new CustomEvent('allNotificationsRead', { detail: data }));
        });

        newSocket.on('disconnect', () => {
            console.log('❌ Socket disconnected');
            setIsConnected(false);
        });

        newSocket.on('error', (error) => {
            console.error('Socket error:', error);
        });

        setSocket(newSocket);

        return () => {
            if (newSocket) {
                newSocket.disconnect();
            }
        };
    }, [user?.id, user?.tenantId]);

    return (
        <SocketContext.Provider value={{ socket, isConnected, notifications, setNotifications }}>
            {children}
        </SocketContext.Provider>
    );
}

export function useSocket() {
    const context = useContext(SocketContext);
    if (!context) {
        throw new Error('useSocket must be used within SocketProvider');
    }
    return context;
}
