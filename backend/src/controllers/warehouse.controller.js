const prisma = require('../config/database');

// Create warehouse
const createWarehouse = async (req, res) => {
    try {
        const { tenantId } = req;
        const { name, code, address, isActive = true } = req.body;

        if (!name || !code) {
            return res.status(400).json({ success: false, message: 'Name and code are required' });
        }

        const existing = await prisma.warehouse.findFirst({
            where: { tenantId, code }
        });

        if (existing) {
            return res.status(400).json({ success: false, message: 'Warehouse code already exists' });
        }

        const warehouse = await prisma.warehouse.create({
            data: {
                tenantId,
                name,
                code,
                address: address || null,
                isActive: Boolean(isActive)
            }
        });

        return res.status(201).json({ success: true, message: 'Warehouse created successfully', data: warehouse });
    } catch (error) {
        console.error('Create warehouse error:', error);
        return res.status(500).json({ success: false, message: 'Failed to create warehouse' });
    }
};

// Get warehouses
const getWarehouses = async (req, res) => {
    try {
        const { tenantId } = req;
        const { search, page = 1, limit = 20, status } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);

        const whereClause = {
            tenantId,
            ...(status === 'active' && { isActive: true }),
            ...(status === 'inactive' && { isActive: false }),
            ...(search && {
                OR: [
                    { name: { contains: search, mode: 'insensitive' } },
                    { code: { contains: search, mode: 'insensitive' } }
                ]
            })
        };

        const [warehouses, total] = await Promise.all([
            prisma.warehouse.findMany({
                where: whereClause,
                include: {
                    _count: {
                        select: { stocks: true }
                    }
                },
                orderBy: { createdAt: 'desc' },
                skip,
                take: parseInt(limit)
            }),
            prisma.warehouse.count({ where: whereClause })
        ]);

        return res.json({
            success: true,
            data: warehouses,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / parseInt(limit))
            }
        });
    } catch (error) {
        console.error('Get warehouses error:', error);
        return res.status(500).json({ success: false, message: 'Failed to fetch warehouses' });
    }
};

// Get warehouse
const getWarehouse = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;

        const warehouse = await prisma.warehouse.findFirst({
            where: { id, tenantId },
            include: {
                stocks: {
                    include: {
                        product: {
                            select: { id: true, name: true, sku: true }
                        }
                    }
                }
            }
        });

        if (!warehouse) {
            return res.status(404).json({ success: false, message: 'Warehouse not found' });
        }

        return res.json({ success: true, data: warehouse });
    } catch (error) {
        console.error('Get warehouse error:', error);
        return res.status(500).json({ success: false, message: 'Failed to fetch warehouse' });
    }
};

// Update warehouse
const updateWarehouse = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;
        const { name, code, address, isActive } = req.body;

        const warehouse = await prisma.warehouse.findFirst({ where: { id, tenantId } });
        if (!warehouse) {
            return res.status(404).json({ success: false, message: 'Warehouse not found' });
        }

        if (code && code !== warehouse.code) {
            const existing = await prisma.warehouse.findFirst({ where: { tenantId, code } });
            if (existing) {
                return res.status(400).json({ success: false, message: 'Warehouse code already exists' });
            }
        }

        const updated = await prisma.warehouse.update({
            where: { id },
            data: {
                ...(name !== undefined && { name }),
                ...(code !== undefined && { code }),
                ...(address !== undefined && { address }),
                ...(isActive !== undefined && { isActive: Boolean(isActive) })
            }
        });

        return res.json({ success: true, message: 'Warehouse updated successfully', data: updated });
    } catch (error) {
        console.error('Update warehouse error:', error);
        return res.status(500).json({ success: false, message: 'Failed to update warehouse' });
    }
};

// Soft delete warehouse (set inactive)
const deleteWarehouse = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;

        const warehouse = await prisma.warehouse.findFirst({ where: { id, tenantId } });
        if (!warehouse) {
            return res.status(404).json({ success: false, message: 'Warehouse not found' });
        }

        await prisma.warehouse.update({ where: { id }, data: { isActive: false } });

        return res.json({ success: true, message: 'Warehouse deactivated successfully' });
    } catch (error) {
        console.error('Delete warehouse error:', error);
        return res.status(500).json({ success: false, message: 'Failed to delete warehouse' });
    }
};

module.exports = {
    createWarehouse,
    getWarehouses,
    getWarehouse,
    updateWarehouse,
    deleteWarehouse
};
