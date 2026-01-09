const prisma = require('../config/database');

// Available permissions modules and actions
const PERMISSION_MODULES = {
    leads: ['create', 'read', 'update', 'delete', 'assign', 'export'],
    customers: ['create', 'read', 'update', 'delete', 'export'],
    products: ['create', 'read', 'update', 'delete', 'export'],
    categories: ['create', 'read', 'update', 'delete'],
    opportunities: ['create', 'read', 'update', 'delete', 'assign', 'export'],
    quotations: ['create', 'read', 'update', 'delete', 'send', 'export'],
    orders: ['create', 'read', 'update', 'delete', 'export'],
    invoices: ['create', 'read', 'update', 'delete', 'send', 'export'],
    tasks: ['create', 'read', 'update', 'delete', 'assign'],
    transactions: ['create', 'read', 'update', 'delete', 'export'],
    reports: ['view', 'export'],
    settings: ['view', 'update'],
    users: ['create', 'read', 'update', 'delete', 'manage_roles'],
    departments: ['create', 'read', 'update', 'delete'],
    warehouses: ['create', 'read', 'update', 'delete'],
};

// Get all custom roles
exports.getRoles = async (req, res) => {
    try {
        const { tenantId } = req;
        const { search, isActive } = req.query;

        const where = { tenantId };

        if (search) {
            where.name = { contains: search, mode: 'insensitive' };
        }

        if (isActive !== undefined) {
            where.isActive = isActive === 'true';
        }

        const roles = await prisma.customRole.findMany({
            where,
            include: {
                _count: {
                    select: { users: true },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        res.json({
            success: true,
            data: { roles },
        });
    } catch (error) {
        console.error('Get roles error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get roles',
        });
    }
};

// Get single role
exports.getRole = async (req, res) => {
    try {
        const { id } = req.params;
        const { tenantId } = req;

        const role = await prisma.customRole.findFirst({
            where: { id, tenantId },
            include: {
                users: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                        role: true,
                    },
                },
            },
        });

        if (!role) {
            return res.status(404).json({
                success: false,
                message: 'Role not found',
            });
        }

        res.json({
            success: true,
            data: { role },
        });
    } catch (error) {
        console.error('Get role error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get role',
        });
    }
};

// Create custom role
exports.createRole = async (req, res) => {
    try {
        const { tenantId } = req;
        const { name, description, permissions, isActive } = req.body;

        // Validate required fields
        if (!name || !permissions) {
            return res.status(400).json({
                success: false,
                message: 'Name and permissions are required',
            });
        }

        // Validate permissions structure
        if (!Array.isArray(permissions)) {
            return res.status(400).json({
                success: false,
                message: 'Permissions must be an array',
            });
        }

        // Validate each permission
        for (const perm of permissions) {
            if (!perm.module || !perm.actions) {
                return res.status(400).json({
                    success: false,
                    message: 'Each permission must have module and actions',
                });
            }

            if (!PERMISSION_MODULES[perm.module]) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid module: ${perm.module}`,
                });
            }

            const validActions = PERMISSION_MODULES[perm.module];
            const invalidActions = perm.actions.filter(action => !validActions.includes(action));

            if (invalidActions.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid actions for ${perm.module}: ${invalidActions.join(', ')}`,
                });
            }
        }

        // Check for duplicate name
        const existing = await prisma.customRole.findFirst({
            where: { tenantId, name },
        });

        if (existing) {
            return res.status(400).json({
                success: false,
                message: 'A role with this name already exists',
            });
        }

        const role = await prisma.customRole.create({
            data: {
                tenantId,
                name,
                description,
                permissions,
                isActive: isActive !== undefined ? isActive : true,
            },
            include: {
                _count: {
                    select: { users: true },
                },
            },
        });

        res.status(201).json({
            success: true,
            message: 'Custom role created successfully',
            data: { role },
        });
    } catch (error) {
        console.error('Create role error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create role',
        });
    }
};

// Update custom role
exports.updateRole = async (req, res) => {
    try {
        const { id } = req.params;
        const { tenantId } = req;
        const { name, description, permissions, isActive } = req.body;

        const role = await prisma.customRole.findFirst({
            where: { id, tenantId },
        });

        if (!role) {
            return res.status(404).json({
                success: false,
                message: 'Role not found',
            });
        }

        // Validate permissions if provided
        if (permissions) {
            if (!Array.isArray(permissions)) {
                return res.status(400).json({
                    success: false,
                    message: 'Permissions must be an array',
                });
            }

            for (const perm of permissions) {
                if (!perm.module || !perm.actions) {
                    return res.status(400).json({
                        success: false,
                        message: 'Each permission must have module and actions',
                    });
                }

                if (!PERMISSION_MODULES[perm.module]) {
                    return res.status(400).json({
                        success: false,
                        message: `Invalid module: ${perm.module}`,
                    });
                }

                const validActions = PERMISSION_MODULES[perm.module];
                const invalidActions = perm.actions.filter(action => !validActions.includes(action));

                if (invalidActions.length > 0) {
                    return res.status(400).json({
                        success: false,
                        message: `Invalid actions for ${perm.module}: ${invalidActions.join(', ')}`,
                    });
                }
            }
        }

        // Check for duplicate name
        if (name && name !== role.name) {
            const existing = await prisma.customRole.findFirst({
                where: { tenantId, name, id: { not: id } },
            });

            if (existing) {
                return res.status(400).json({
                    success: false,
                    message: 'A role with this name already exists',
                });
            }
        }

        const data = {};
        if (name !== undefined) data.name = name;
        if (description !== undefined) data.description = description;
        if (permissions !== undefined) data.permissions = permissions;
        if (isActive !== undefined) data.isActive = isActive;

        const updatedRole = await prisma.customRole.update({
            where: { id },
            data,
            include: {
                _count: {
                    select: { users: true },
                },
            },
        });

        res.json({
            success: true,
            message: 'Custom role updated successfully',
            data: { role: updatedRole },
        });
    } catch (error) {
        console.error('Update role error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update role',
        });
    }
};

// Delete custom role
exports.deleteRole = async (req, res) => {
    try {
        const { id } = req.params;
        const { tenantId } = req;

        const role = await prisma.customRole.findFirst({
            where: { id, tenantId },
            include: {
                _count: {
                    select: { users: true },
                },
            },
        });

        if (!role) {
            return res.status(404).json({
                success: false,
                message: 'Role not found',
            });
        }

        // Check if role is assigned to users
        if (role._count.users > 0) {
            return res.status(400).json({
                success: false,
                message: `Cannot delete role assigned to ${role._count.users} user(s). Please reassign users first.`,
            });
        }

        await prisma.customRole.delete({
            where: { id },
        });

        res.json({
            success: true,
            message: 'Custom role deleted successfully',
        });
    } catch (error) {
        console.error('Delete role error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete role',
        });
    }
};

// Get available permissions
exports.getAvailablePermissions = async (req, res) => {
    try {
        const modules = Object.keys(PERMISSION_MODULES).map(module => ({
            module,
            actions: PERMISSION_MODULES[module],
        }));

        res.json({
            success: true,
            data: { modules },
        });
    } catch (error) {
        console.error('Get permissions error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get available permissions',
        });
    }
};

// Assign role to user
exports.assignRoleToUser = async (req, res) => {
    try {
        const { userId } = req.params;
        const { roleId } = req.body;
        const { tenantId } = req;

        const user = await prisma.user.findFirst({
            where: { id: userId, tenantId },
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found',
            });
        }

        // If roleId is provided, validate it
        if (roleId) {
            const role = await prisma.customRole.findFirst({
                where: { id: roleId, tenantId, isActive: true },
            });

            if (!role) {
                return res.status(404).json({
                    success: false,
                    message: 'Role not found or inactive',
                });
            }
        }

        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: { customRoleId: roleId || null },
            include: {
                customRole: true,
            },
        });

        res.json({
            success: true,
            message: roleId ? 'Role assigned successfully' : 'Role removed successfully',
            data: { user: updatedUser },
        });
    } catch (error) {
        console.error('Assign role error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to assign role',
        });
    }
};
