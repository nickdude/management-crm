const prisma = require('../config/database');
const { hashPassword } = require('../utils/password');
const { checkUserLimit } = require('../utils/subscriptionLimits');

// Departments
const listDepartments = async (req, res) => {
    try {
        const { tenantId } = req;
        const departments = await prisma.department.findMany({
            where: { tenantId },
            orderBy: { name: 'asc' },
            include: { designations: { select: { id: true, name: true } } }
        });
        res.json({ success: true, data: { departments } });
    } catch (error) {
        console.error('List departments error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch departments', error: error.message });
    }
};

const createDepartment = async (req, res) => {
    try {
        const { tenantId } = req;
        const { name, description } = req.body;

        const existing = await prisma.department.findFirst({ where: { tenantId, name } });
        if (existing) {
            return res.status(400).json({ success: false, message: 'Department with this name already exists' });
        }

        const department = await prisma.department.create({
            data: { tenantId, name, description }
        });

        res.status(201).json({
            success: true,
            message: 'Department created successfully',
            data: { department }
        });
    } catch (error) {
        console.error('Create department error:', error);
        res.status(500).json({ success: false, message: 'Failed to create department', error: error.message });
    }
};

const updateDepartment = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;
        const { name, description } = req.body;

        const existing = await prisma.department.findFirst({ where: { id, tenantId } });
        if (!existing) {
            return res.status(404).json({ success: false, message: 'Department not found' });
        }

        if (name && name !== existing.name) {
            const dup = await prisma.department.findFirst({ where: { tenantId, name } });
            if (dup) {
                return res.status(400).json({ success: false, message: 'Department with this name already exists' });
            }
        }

        const department = await prisma.department.update({
            where: { id },
            data: { ...(name && { name }), ...(description !== undefined && { description }) }
        });

        res.json({ success: true, message: 'Department updated successfully', data: { department } });
    } catch (error) {
        console.error('Update department error:', error);
        res.status(500).json({ success: false, message: 'Failed to update department', error: error.message });
    }
};

const deleteDepartment = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;

        const existing = await prisma.department.findFirst({ where: { id, tenantId } });
        if (!existing) {
            return res.status(404).json({ success: false, message: 'Department not found' });
        }

        await prisma.department.delete({ where: { id } });
        res.json({ success: true, message: 'Department deleted successfully' });
    } catch (error) {
        console.error('Delete department error:', error);
        res.status(500).json({ success: false, message: 'Failed to delete department', error: error.message });
    }
};

// Designations
const listDesignations = async (req, res) => {
    try {
        const { tenantId } = req;
        const { departmentId } = req.query;

        if (departmentId) {
            const dept = await prisma.department.findFirst({ where: { id: departmentId, tenantId } });
            if (!dept) {
                return res.status(404).json({ success: false, message: 'Department not found for this tenant' });
            }
        }

        const designations = await prisma.designation.findMany({
            where: {
                tenantId,
                ...(departmentId && { departmentId })
            },
            orderBy: { name: 'asc' },
            include: {
                department: { select: { id: true, name: true } }
            }
        });

        res.json({ success: true, data: { designations } });
    } catch (error) {
        console.error('List designations error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch designations', error: error.message });
    }
};

const createDesignation = async (req, res) => {
    try {
        const { tenantId } = req;
        const { name, description, departmentId } = req.body;

        const existing = await prisma.designation.findFirst({ where: { tenantId, name } });
        if (existing) {
            return res.status(400).json({ success: false, message: 'Designation with this name already exists' });
        }

        let department;
        if (departmentId) {
            department = await prisma.department.findFirst({ where: { id: departmentId, tenantId } });
            if (!department) {
                return res.status(404).json({ success: false, message: 'Department not found for this tenant' });
            }
        }

        const designation = await prisma.designation.create({
            data: {
                tenantId,
                name,
                description,
                departmentId: department ? department.id : null
            }
        });

        res.status(201).json({
            success: true,
            message: 'Designation created successfully',
            data: { designation }
        });
    } catch (error) {
        console.error('Create designation error:', error);
        res.status(500).json({ success: false, message: 'Failed to create designation', error: error.message });
    }
};

const updateDesignation = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;
        const { name, description, departmentId } = req.body;

        const existing = await prisma.designation.findFirst({ where: { id, tenantId } });
        if (!existing) {
            return res.status(404).json({ success: false, message: 'Designation not found' });
        }

        if (name && name !== existing.name) {
            const dup = await prisma.designation.findFirst({ where: { tenantId, name } });
            if (dup) {
                return res.status(400).json({ success: false, message: 'Designation with this name already exists' });
            }
        }

        let department = null;
        if (departmentId !== undefined) {
            if (departmentId) {
                department = await prisma.department.findFirst({ where: { id: departmentId, tenantId } });
                if (!department) {
                    return res.status(404).json({ success: false, message: 'Department not found for this tenant' });
                }
            }
        }

        const designation = await prisma.designation.update({
            where: { id },
            data: {
                ...(name && { name }),
                ...(description !== undefined && { description }),
                ...(departmentId !== undefined && { departmentId: department ? department.id : null })
            },
            include: { department: { select: { id: true, name: true } } }
        });

        res.json({ success: true, message: 'Designation updated successfully', data: { designation } });
    } catch (error) {
        console.error('Update designation error:', error);
        res.status(500).json({ success: false, message: 'Failed to update designation', error: error.message });
    }
};

const deleteDesignation = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;

        const existing = await prisma.designation.findFirst({ where: { id, tenantId } });
        if (!existing) {
            return res.status(404).json({ success: false, message: 'Designation not found' });
        }

        await prisma.designation.delete({ where: { id } });
        res.json({ success: true, message: 'Designation deleted successfully' });
    } catch (error) {
        console.error('Delete designation error:', error);
        res.status(500).json({ success: false, message: 'Failed to delete designation', error: error.message });
    }
};

// Staff
const listStaff = async (req, res) => {
    try {
        const { tenantId } = req;
        const staff = await prisma.user.findMany({
            where: { tenantId, role: 'STAFF' },
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                phone: true,
                role: true,
                customRoleId: true,
                customRole: { select: { id: true, name: true } },
                isActive: true,
                department: { select: { id: true, name: true } },
                designation: { select: { id: true, name: true } },
                createdAt: true
            }
        });

        res.json({ success: true, data: { staff } });
    } catch (error) {
        console.error('List staff error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch staff', error: error.message });
    }
};

const createStaff = async (req, res) => {
    try {
        const { tenantId } = req;
        const currentUser = req.user;
        const { email, password, firstName, lastName, phone, departmentId, designationId, customRoleId } = req.body;

        // Check user limit for non-super-admin users
        if (currentUser.role !== 'SUPER_ADMIN') {
            const limitCheck = await checkUserLimit(tenantId);
            if (!limitCheck.allowed) {
                return res.status(403).json({
                    success: false,
                    message: limitCheck.message,
                    code: 'USER_LIMIT_REACHED',
                    usage: {
                        current: limitCheck.currentCount,
                        limit: limitCheck.limit,
                    },
                });
            }
        }

        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ success: false, message: 'User with this email already exists' });
        }

        let department;
        if (departmentId) {
            department = await prisma.department.findFirst({ where: { id: departmentId, tenantId } });
            if (!department) {
                return res.status(404).json({ success: false, message: 'Department not found for this tenant' });
            }
        }

        let designation;
        if (designationId) {
            designation = await prisma.designation.findFirst({ where: { id: designationId, tenantId } });
            if (!designation) {
                return res.status(404).json({ success: false, message: 'Designation not found for this tenant' });
            }
        }

        let customRole;
        if (customRoleId) {
            customRole = await prisma.customRole.findFirst({ where: { id: customRoleId, tenantId, isActive: true } });
            if (!customRole) {
                return res.status(404).json({ success: false, message: 'Role not found or inactive for this tenant' });
            }
        }

        const hashedPassword = await hashPassword(password);

        const user = await prisma.user.create({
            data: {
                email,
                password: hashedPassword,
                firstName,
                lastName,
                phone,
                tenantId,
                role: 'STAFF',
                departmentId: department ? department.id : null,
                designationId: designation ? designation.id : null,
                customRoleId: customRole ? customRole.id : null
            },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                phone: true,
                role: true,
                customRoleId: true,
                customRole: { select: { id: true, name: true } },
                isActive: true,
                department: { select: { id: true, name: true } },
                designation: { select: { id: true, name: true } },
                createdAt: true
            }
        });

        res.status(201).json({
            success: true,
            message: 'Staff created successfully',
            data: { user }
        });
    } catch (error) {
        console.error('Create staff error:', error);
        res.status(500).json({ success: false, message: 'Failed to create staff', error: error.message });
    }
};

const getStaffById = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;

        const staff = await prisma.user.findFirst({
            where: { id, tenantId, role: 'STAFF' },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                phone: true,
                role: true,
                customRoleId: true,
                customRole: { select: { id: true, name: true } },
                isActive: true,
                department: { select: { id: true, name: true } },
                designation: { select: { id: true, name: true } },
                createdAt: true
            }
        });

        if (!staff) {
            return res.status(404).json({ success: false, message: 'Staff not found' });
        }

        res.json({ success: true, data: { staff } });
    } catch (error) {
        console.error('Get staff error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch staff', error: error.message });
    }
};

const updateStaff = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;
        const { firstName, lastName, phone, departmentId, designationId, customRoleId, isActive } = req.body;

        const existing = await prisma.user.findFirst({
            where: { id, tenantId, role: 'STAFF' }
        });

        if (!existing) {
            return res.status(404).json({ success: false, message: 'Staff not found' });
        }

        let department;
        if (departmentId !== undefined) {
            if (departmentId) {
                department = await prisma.department.findFirst({ where: { id: departmentId, tenantId } });
                if (!department) {
                    return res.status(404).json({ success: false, message: 'Department not found for this tenant' });
                }
            }
        }

        let designation;
        if (designationId !== undefined) {
            if (designationId) {
                designation = await prisma.designation.findFirst({ where: { id: designationId, tenantId } });
                if (!designation) {
                    return res.status(404).json({ success: false, message: 'Designation not found for this tenant' });
                }
            }
        }

        let customRole;
        if (customRoleId !== undefined) {
            if (customRoleId) {
                customRole = await prisma.customRole.findFirst({ where: { id: customRoleId, tenantId, isActive: true } });
                if (!customRole) {
                    return res.status(404).json({ success: false, message: 'Role not found or inactive for this tenant' });
                }
            }
        }

        const staff = await prisma.user.update({
            where: { id },
            data: {
                ...(firstName && { firstName }),
                ...(lastName && { lastName }),
                ...(phone !== undefined && { phone }),
                ...(departmentId !== undefined && { departmentId: department ? department.id : null }),
                ...(designationId !== undefined && { designationId: designation ? designation.id : null }),
                ...(customRoleId !== undefined && { customRoleId: customRole ? customRole.id : null }),
                ...(isActive !== undefined && { isActive })
            },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                phone: true,
                role: true,
                customRoleId: true,
                customRole: { select: { id: true, name: true } },
                isActive: true,
                department: { select: { id: true, name: true } },
                designation: { select: { id: true, name: true } },
                createdAt: true
            }
        });

        res.json({ success: true, message: 'Staff updated successfully', data: { staff } });
    } catch (error) {
        console.error('Update staff error:', error);
        res.status(500).json({ success: false, message: 'Failed to update staff', error: error.message });
    }
};

const deleteStaff = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;

        const existing = await prisma.user.findFirst({
            where: { id, tenantId, role: 'STAFF' }
        });

        if (!existing) {
            return res.status(404).json({ success: false, message: 'Staff not found' });
        }

        await prisma.user.delete({ where: { id } });
        res.json({ success: true, message: 'Staff deleted successfully' });
    } catch (error) {
        console.error('Delete staff error:', error);
        res.status(500).json({ success: false, message: 'Failed to delete staff', error: error.message });
    }
};

// Get staff for assignment (includes current user)
const getStaffForAssignment = async (req, res) => {
    try {
        const { tenantId, user } = req;

        const staff = await prisma.user.findMany({
            where: { tenantId, role: { in: ['STAFF', 'ADMIN', 'SUPER_ADMIN'] } },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                role: true,
                avatar: true
            },
            orderBy: { firstName: 'asc' }
        });

        res.json({ success: true, data: { staff } });
    } catch (error) {
        console.error('Get staff for assignment error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch staff', error: error.message });
    }
};

module.exports = {
    listDepartments,
    createDepartment,
    updateDepartment,
    deleteDepartment,
    listDesignations,
    createDesignation,
    updateDesignation,
    deleteDesignation,
    listStaff,
    createStaff,
    getStaffById,
    updateStaff,
    deleteStaff,
    getStaffForAssignment
};
