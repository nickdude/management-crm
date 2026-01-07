const { Server } = require('socket.io');

class SocketService {
    constructor(server) {
        this.io = new Server(server, {
            cors: {
                origin: [
                    'http://localhost:3000',
                    'http://localhost:3001',
                    'http://127.0.0.1:3000',
                    'http://127.0.0.1:3001',
                    process.env.FRONTEND_URL
                ].filter(Boolean),
                credentials: true,
                methods: ['GET', 'POST']
            }
        });

        // Store active user connections
        this.userSockets = {}; // userId -> Set of socketIds
        this.socketUsers = {}; // socketId -> userId

        this.setupEventHandlers();
    }

    setupEventHandlers() {
        this.io.on('connection', (socket) => {
            console.log(`🔌 Socket connected: ${socket.id}`);

            // User joins with their user ID
            socket.on('join', (userId) => {
                this.addUserSocket(userId, socket.id);
                console.log(`👤 User ${userId} joined with socket ${socket.id}`);
                socket.emit('joined', { status: 'ok', userId, socketId: socket.id });
            });

            // Handle disconnect
            socket.on('disconnect', () => {
                const userId = this.socketUsers[socket.id];
                if (userId) {
                    this.removeUserSocket(userId, socket.id);
                    console.log(`👤 User ${userId} disconnected from socket ${socket.id}`);
                }
                console.log(`🔌 Socket disconnected: ${socket.id}`);
            });

            // Error handling
            socket.on('error', (error) => {
                console.error(`Socket error for ${socket.id}:`, error);
            });
        });
    }

    addUserSocket(userId, socketId) {
        if (!this.userSockets[userId]) {
            this.userSockets[userId] = new Set();
        }
        this.userSockets[userId].add(socketId);
        this.socketUsers[socketId] = userId;
    }

    removeUserSocket(userId, socketId) {
        if (this.userSockets[userId]) {
            this.userSockets[userId].delete(socketId);
            if (this.userSockets[userId].size === 0) {
                delete this.userSockets[userId];
            }
        }
        delete this.socketUsers[socketId];
    }

    // Send notification to specific user
    notifyUser(userId, notification) {
        console.log(`[SOCKET SERVICE] notifyUser called for userId: ${userId}`);
        console.log(`[SOCKET SERVICE] Active user connections:`, Object.keys(this.userSockets));

        if (this.userSockets[userId]) {
            console.log(`[SOCKET SERVICE] User ${userId} has ${this.userSockets[userId].size} active connection(s)`);
            this.userSockets[userId].forEach(socketId => {
                // Determine event name based on notification type
                let eventName = 'notification';
                if (notification.type === 'NOTIFICATION_READ') {
                    eventName = 'notification_read';
                } else if (notification.type === 'ALL_NOTIFICATIONS_READ') {
                    eventName = 'all_notifications_read';
                }

                console.log(`[SOCKET SERVICE] Emitting '${eventName}' event to socket ${socketId}`);
                this.io.to(socketId).emit(eventName, {
                    ...notification,
                    timestamp: new Date().toISOString()
                });
            });
            console.log(`📬 Notification sent to user ${userId}`);
        } else {
            console.warn(`[SOCKET SERVICE] User ${userId} is not currently connected`);
        }
    }

    // Send notification to multiple users
    notifyUsers(userIds, notification) {
        userIds.forEach(userId => this.notifyUser(userId, notification));
    }

    // Send notification to all users in a tenant (tenant admins)
    notifyTenant(tenantId, notification) {
        // This would need to be implemented with a tenant-socket mapping
        // For now, we'll send to all connected users
        this.io.emit('notification', {
            ...notification,
            timestamp: new Date().toISOString()
        });
    }

    // Broadcast notification to all admins in a tenant
    notifyTenantAdmins(tenantId, userIds, notification) {
        userIds.forEach(userId => this.notifyUser(userId, notification));
    }

    getConnectedUsers() {
        return Object.keys(this.userSockets);
    }

    isUserOnline(userId) {
        return this.userSockets[userId] && this.userSockets[userId].size > 0;
    }
}

module.exports = SocketService;
