const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const http = require('http');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

// Initialize Socket.io
const SocketService = require('./services/socket.service');
const socketService = new SocketService(server);

// Set socket service for notifications
const NotificationService = require('./services/notification.service');
NotificationService.setSocketService(socketService);

// Middleware
app.use(helmet());
app.use(cors({
    origin: function (origin, callback) {
        const allowedOrigins = [
            'http://localhost:3000',
            'http://localhost:3001',
            'http://localhost:3002',
            'http://127.0.0.1:3000',
            'http://127.0.0.1:3001',
            'http://127.0.0.1:3002',
            process.env.FRONTEND_URL,
        ].filter(Boolean);

        if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV === 'development') {
            callback(null, true);
        } else {
            callback(new Error('CORS not allowed'));
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Tenant-ID'],
    optionsSuccessStatus: 200
}));
app.use(compression());
app.use(morgan('dev'));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(cookieParser());

// Health check route
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'OK',
        message: 'CRM API is running',
        timestamp: new Date().toISOString()
    });
});

// API Routes
app.use('/api/v1/auth', require('./routes/auth.routes'));
app.use('/api/v1/leads', require('./routes/lead.routes'));
app.use('/api/v1/opportunities', require('./routes/opportunity.routes'));
app.use('/api/v1/organization', require('./routes/organization.routes'));
app.use('/api/v1/customers', require('./routes/customer.routes'));
app.use('/api/v1/quotations', require('./routes/quotation.routes'));
app.use('/api/v1/invoices', require('./routes/invoice.routes'));
app.use('/api/v1/products', require('./routes/product.routes'));
app.use('/api/v1/categories', require('./routes/category.routes'));
app.use('/api/v1/warehouses', require('./routes/warehouse.routes'));
app.use('/api/v1/stocks', require('./routes/stock.routes'));
app.use('/api/v1/tasks', require('./routes/task.routes'));
app.use('/api/v1/transactions', require('./routes/transaction.routes'));
app.use('/api/v1/notifications', require('./routes/notification.routes'));
app.use('/api/v1/subscriptions', require('./routes/subscription.routes'));
app.use('/api/v1/custom-roles', require('./routes/customRole.routes'));
app.use('/api/v1/reports', require('./routes/report.routes'));
app.use('/api/v1/tenant', require('./routes/tenant.routes'));

// Serve uploaded files with CORS headers
app.use('/uploads', (req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    res.header('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
}, express.static('uploads'));

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal Server Error',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📝 Environment: ${process.env.NODE_ENV}`);
    console.log(`🔌 WebSocket server initialized`);

    // Start subscription expiration scheduler
    const { scheduleSubscriptionNotifications } = require('./jobs/subscriptionScheduler');
    scheduleSubscriptionNotifications();
});

module.exports = app;

