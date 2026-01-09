import { useAuth } from '@/contexts/AuthContext';

/**
 * Hook to check user permissions for a specific module and action
 * Returns permission checking functions
 */
export const usePermissions = () => {
    const { user } = useAuth();

    /**
     * Check if user has permission for a specific module and action
     * @param {string} module - The module name (e.g., 'leads', 'customers')
     * @param {string} action - The action (e.g., 'create', 'read', 'update', 'delete')
     * @returns {boolean} - True if user has permission
     */
    const hasPermission = (module, action) => {
        // Super admin and company admins have all permissions
        if (user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN') {
            return true;
        }

        // If user doesn't have a custom role, deny access
        if (!user?.customRole) {
            return false;
        }

        // Normalize module and action names
        const normalizeModule = (m) => {
            const mapping = {
                'accounts': 'customers',
                'account': 'customers',
                'lead': 'leads',
                'opportunity': 'opportunities',
                'task': 'tasks',
                'product': 'products',
                'quotation': 'quotations',
                'invoice': 'invoices',
                'transaction': 'transactions',
                'warehouse': 'warehouses',
                'category': 'categories',
                'report': 'reports',
                'stock': 'stock',
            };
            const normalized = m.toLowerCase();
            return mapping[normalized] || normalized;
        };

        const normalizeAction = (a) => {
            const mapping = {
                'view': 'read',
                'list': 'read',
                'get': 'read',
                'edit': 'update',
                'modify': 'update',
                'remove': 'delete',
                'add': 'create',
            };
            const normalized = a.toLowerCase();
            return mapping[normalized] || normalized;
        };

        const normalizedModule = normalizeModule(module);
        const normalizedAction = normalizeAction(action);

        // Find permission for the module
        const permissions = user.customRole.permissions || [];
        const modulePermission = permissions.find(
            p => normalizeModule(p.module) === normalizedModule
        );

        if (!modulePermission) {
            return false;
        }

        // Check if user has the specific action
        const hasAction = modulePermission.actions.some(
            a => normalizeAction(a) === normalizedAction
        );

        // If checking for 'read' and user has any CRUD action, grant read access
        if (normalizedAction === 'read' && !hasAction) {
            const crudActions = ['create', 'update', 'delete'];
            return modulePermission.actions.some(a =>
                crudActions.includes(normalizeAction(a))
            );
        }

        return hasAction;
    };

    /**
     * Check if user has any permission for a module
     * @param {string} module - The module name
     * @returns {boolean} - True if user has any permission
     */
    const hasAnyPermission = (module) => {
        if (user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN') {
            return true;
        }

        if (!user?.customRole) {
            return false;
        }

        const normalizeModule = (m) => {
            const mapping = {
                'accounts': 'customers',
                'account': 'customers',
                'lead': 'leads',
                'opportunity': 'opportunities',
                'task': 'tasks',
                'product': 'products',
                'quotation': 'quotations',
                'invoice': 'invoices',
                'transaction': 'transactions',
                'warehouse': 'warehouses',
                'category': 'categories',
                'report': 'reports',
                'stock': 'stock',
            };
            const normalized = m.toLowerCase();
            return mapping[normalized] || normalized;
        };

        const normalizedModule = normalizeModule(module);
        const permissions = user.customRole.permissions || [];

        return permissions.some(
            p => normalizeModule(p.module) === normalizedModule &&
                p.actions && p.actions.length > 0
        );
    };

    /**
     * Get all permissions for a module
     * @param {string} module - The module name
     * @returns {object} - Object with create, read, update, delete booleans
     */
    const getModulePermissions = (module) => {
        return {
            create: hasPermission(module, 'create'),
            read: hasPermission(module, 'read'),
            update: hasPermission(module, 'update'),
            delete: hasPermission(module, 'delete'),
        };
    };

    return {
        hasPermission,
        hasAnyPermission,
        getModulePermissions,
    };
};
