const prisma = require('../config/database');

// Create category
const createCategory = async (req, res) => {
    try {
        const { tenantId } = req;
        const { name, description, parentId } = req.body;

        if (!name) {
            return res.status(400).json({ success: false, message: 'Name is required' });
        }

        const existing = await prisma.category.findFirst({
            where: {
                tenantId,
                name: { equals: name, mode: 'insensitive' }
            }
        });

        if (existing) {
            return res.status(400).json({ success: false, message: 'Category with this name already exists' });
        }

        const category = await prisma.category.create({
            data: {
                tenantId,
                name,
                description: description || null,
                parentId: parentId || null
            }
        });

        return res.status(201).json({
            success: true,
            message: 'Category created successfully',
            data: category
        });
    } catch (error) {
        console.error('Create category error:', error);
        return res.status(500).json({ success: false, message: 'Failed to create category' });
    }
};

// Get categories with pagination
const getCategories = async (req, res) => {
    try {
        const { tenantId } = req;
        const { page = 1, limit = 20, search } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);

        const whereClause = {
            tenantId,
            ...(search && { name: { contains: search, mode: 'insensitive' } })
        };

        const [categories, total] = await Promise.all([
            prisma.category.findMany({
                where: whereClause,
                include: {
                    _count: {
                        select: { products: true }
                    }
                },
                orderBy: { createdAt: 'desc' },
                skip,
                take: parseInt(limit)
            }),
            prisma.category.count({ where: whereClause })
        ]);

        return res.json({
            success: true,
            data: categories,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / parseInt(limit))
            }
        });
    } catch (error) {
        console.error('Get categories error:', error);
        return res.status(500).json({ success: false, message: 'Failed to fetch categories' });
    }
};

// Get single category
const getCategory = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;

        const category = await prisma.category.findFirst({
            where: { id, tenantId },
            include: {
                _count: {
                    select: { products: true }
                }
            }
        });

        if (!category) {
            return res.status(404).json({ success: false, message: 'Category not found' });
        }

        return res.json({ success: true, data: category });
    } catch (error) {
        console.error('Get category error:', error);
        return res.status(500).json({ success: false, message: 'Failed to fetch category' });
    }
};

// Update category
const updateCategory = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;
        const { name, description, parentId } = req.body;

        const category = await prisma.category.findFirst({ where: { id, tenantId } });
        if (!category) {
            return res.status(404).json({ success: false, message: 'Category not found' });
        }

        if (name && name !== category.name) {
            const existing = await prisma.category.findFirst({
                where: {
                    tenantId,
                    name: { equals: name, mode: 'insensitive' },
                    NOT: { id }
                }
            });
            if (existing) {
                return res.status(400).json({ success: false, message: 'Category with this name already exists' });
            }
        }

        const updated = await prisma.category.update({
            where: { id },
            data: {
                ...(name !== undefined && { name }),
                ...(description !== undefined && { description }),
                ...(parentId !== undefined && { parentId: parentId || null })
            }
        });

        return res.json({ success: true, message: 'Category updated successfully', data: updated });
    } catch (error) {
        console.error('Update category error:', error);
        return res.status(500).json({ success: false, message: 'Failed to update category' });
    }
};

// Delete category if no products attached
const deleteCategory = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;

        const category = await prisma.category.findFirst({ where: { id, tenantId } });
        if (!category) {
            return res.status(404).json({ success: false, message: 'Category not found' });
        }

        const productCount = await prisma.product.count({ where: { categoryId: id, tenantId } });
        if (productCount > 0) {
            return res.status(400).json({ success: false, message: 'Cannot delete category with linked products' });
        }

        await prisma.category.delete({ where: { id } });

        return res.json({ success: true, message: 'Category deleted successfully' });
    } catch (error) {
        console.error('Delete category error:', error);
        return res.status(500).json({ success: false, message: 'Failed to delete category' });
    }
};

module.exports = {
    createCategory,
    getCategories,
    getCategory,
    updateCategory,
    deleteCategory
};
