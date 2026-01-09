const prisma = require('../config/database');

// Normalize module/action aliases to keep permissions resilient to naming differences
const normalizeModule = (module) => {
    const m = (module || '').toLowerCase();
    const map = {
        lead: 'leads',
        leads: 'leads',
        opportunity: 'opportunities',
        opportunities: 'opportunities',
        task: 'tasks',
        tasks: 'tasks',
        customer: 'customers',
        customers: 'customers',
        account: 'customers',
        accounts: 'customers',
        quotation: 'quotations',
        quotations: 'quotations',
        invoice: 'invoices',
        invoices: 'invoices',
        product: 'products',
        products: 'products',
        category: 'categories',
        categories: 'categories',
        report: 'reports',
        reports: 'reports',
        transaction: 'transactions',
        transactions: 'transactions',
        warehouse: 'warehouses',
        warehouses: 'warehouses',
        department: 'departments',
        departments: 'departments',
        setting: 'settings',
        settings: 'settings',
        user: 'users',
        users: 'users',
    };
    return map[m] || m;
};

const normalizeAction = (action) => {
    const a = (action || '').toLowerCase();
    if (a === 'view') return 'read';
    return a;
};

/**
 * Check if user has permission for a specific module and action
 * @param {string} module - The module name (e.g., 'leads', 'customers')
 * @param {string} action - The action (e.g., 'create', 'read', 'update', 'delete')
 */
const checkPermission = (module, action) => {
    return async (req, res, next) => {
        try {
            const { user } = req;
            const normalizedModule = normalizeModule(module);
            const normalizedAction = normalizeAction(action);

            // Super admin and Admin have all permissions
            if (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') {
                return next();
            }

            // Check if user has custom role
            if (!user.customRoleId) {
                // If no custom role, allow based on basic role
                // MANAGER has most permissions, EMPLOYEE/STAFF have limited
                if (user.role === 'MANAGER') {
                    // Managers can do most things except delete users and manage settings
                    if (normalizedModule === 'users' && ['delete', 'manage_roles'].includes(normalizedAction)) {
                        return res.status(403).json({
                            success: false,
                            message: 'You do not have permission to perform this action',
                            code: 'PERMISSION_DENIED',
                        });
                    }
                    return next();
                }

                // EMPLOYEE/STAFF have limited permissions
                const allowedActions = {
                    leads: ['read', 'create', 'update'],
                    customers: ['read', 'create', 'update'],
                    products: ['read'],
                    opportunities: ['read', 'create', 'update'],
                    quotations: ['read', 'create'],
                    tasks: ['read', 'create', 'update'],
                    reports: ['view'],
                };

                if (allowedActions[normalizedModule] && allowedActions[normalizedModule].includes(normalizedAction)) {
                    return next();
                }

                return res.status(403).json({
                    success: false,
                    message: 'You do not have permission to perform this action',
                    code: 'PERMISSION_DENIED',
                });
            }

            // Fetch custom role with permissions
            const customRole = await prisma.customRole.findUnique({
                where: { id: user.customRoleId },
                select: { permissions: true, isActive: true, name: true },
            });

            if (!customRole || !customRole.isActive) {
                return res.status(403).json({
                    success: false,
                    message: 'Your role is inactive. Please contact your administrator.',
                    code: 'ROLE_INACTIVE',
                });
            }

            // Check if permission exists
            const permissions = customRole.permissions;
            const modulePermission = permissions.find(p => normalizeModule(p.module) === normalizedModule);

            if (!modulePermission) {
                return res.status(403).json({
                    success: false,
                    message: 'You do not have permission to perform this action',
                    code: 'PERMISSION_DENIED',
                    required: { module: normalizedModule, action: normalizedAction },
                });
            }

            // Allow read if any other action for the module is granted, to keep CRUD roles from blocking reads
            const hasAction = modulePermission.actions.some(a => normalizeAction(a) === normalizedAction);
            const hasImplicitRead = normalizedAction === 'read' && modulePermission.actions.length > 0;

            if (!hasAction && !hasImplicitRead) {
                return res.status(403).json({
                    success: false,
                    message: 'You do not have permission to perform this action',
                    code: 'PERMISSION_DENIED',
                    required: { module: normalizedModule, action: normalizedAction },
                });
            }

            // Permission granted
            next();
        } catch (error) {
            console.error('Permission check error:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to check permissions',
            });
        }
    };
};

/**
 * Get user's effective permissions
 */
const getUserPermissions = async (user) => {
    try {
        // Super admin has all permissions
        if (user.role === 'SUPER_ADMIN') {
            return {
                all: true,
                modules: {},
            };
        }

        // Admin has all permissions except super admin functions
        if (user.role === 'ADMIN') {
            return {
                all: true,
                modules: {},
            };
        }

        // Check custom role
        if (user.customRoleId) {
            const customRole = await prisma.customRole.findUnique({
                where: { id: user.customRoleId },
                select: { permissions: true, isActive: true, name: true },
            });

            if (customRole && customRole.isActive) {
                const modules = {};
                customRole.permissions.forEach(perm => {
                    modules[perm.module] = perm.actions;
                });

                return {
                    all: false,
                    roleName: customRole.name,
                    modules,
                };
            }
        }

        // Default permissions based on role
        if (user.role === 'MANAGER') {
            return {
                all: false,
                modules: {
                    leads: ['create', 'read', 'update', 'delete', 'assign', 'export'],
                    customers: ['create', 'read', 'update', 'delete', 'export'],
                    products: ['create', 'read', 'update', 'delete', 'export'],
                    opportunities: ['create', 'read', 'update', 'delete', 'assign', 'export'],
                    quotations: ['create', 'read', 'update', 'delete', 'send', 'export'],
                    orders: ['create', 'read', 'update', 'export'],
                    invoices: ['create', 'read', 'update', 'send', 'export'],
                    tasks: ['create', 'read', 'update', 'delete', 'assign'],
                    transactions: ['create', 'read', 'update', 'export'],
                    reports: ['view', 'export'],
                    users: ['read', 'create', 'update'],
                    departments: ['create', 'read', 'update'],
                },
            };
        }

        // EMPLOYEE/STAFF default permissions
        return {
            all: false,
            modules: {
                leads: ['create', 'read', 'update'],
                customers: ['create', 'read', 'update'],
                products: ['read'],
                opportunities: ['create', 'read', 'update'],
                quotations: ['create', 'read'],
                tasks: ['create', 'read', 'update'],
                reports: ['view'],
            },
        };
    } catch (error) {
        console.error('Get user permissions error:', error);
        return {
            all: false,
            modules: {},
        };
    }
};

module.exports = {
    checkPermission,
    getUserPermissions,
};
