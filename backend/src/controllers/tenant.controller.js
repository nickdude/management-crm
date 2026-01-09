const prisma = require('../config/database');
const path = require('path');
const fs = require('fs').promises;

// Get tenant details
exports.getTenant = async (req, res) => {
    try {
        const { tenantId } = req;

        const tenant = await prisma.tenant.findUnique({
            where: { id: tenantId },
            select: {
                id: true,
                name: true,
                slug: true,
                domain: true,
                logo: true,
                plan: true,
                isActive: true,
                subscriptionStatus: true,
                subscriptionStartDate: true,
                subscriptionEndDate: true,
                trialEndsAt: true,
                settings: true,
                createdAt: true,
                subscriptionPlan: {
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        price: true,
                        maxLeads: true,
                        maxUsers: true,
                        maxStorage: true,
                        features: true,
                    },
                },
            },
        });

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: 'Tenant not found',
            });
        }

        res.json({
            success: true,
            data: { tenant },
        });
    } catch (error) {
        console.error('Get tenant error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch tenant details',
            error: error.message,
        });
    }
};

// Update tenant details
exports.updateTenant = async (req, res) => {
    try {
        const { tenantId } = req;
        const { name, domain, settings } = req.body;

        // Check permissions - only ADMIN and SUPER_ADMIN can update
        if (!['ADMIN', 'SUPER_ADMIN'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'You do not have permission to update tenant settings',
            });
        }

        const updateData = {};
        if (name) updateData.name = name;
        if (domain !== undefined) updateData.domain = domain;
        if (settings) updateData.settings = settings;

        const tenant = await prisma.tenant.update({
            where: { id: tenantId },
            data: updateData,
            select: {
                id: true,
                name: true,
                slug: true,
                domain: true,
                logo: true,
                plan: true,
                settings: true,
            },
        });

        res.json({
            success: true,
            message: 'Tenant updated successfully',
            data: { tenant },
        });
    } catch (error) {
        console.error('Update tenant error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update tenant',
            error: error.message,
        });
    }
};

// Upload tenant logo
exports.uploadLogo = async (req, res) => {
    try {
        const { tenantId } = req;

        // Check permissions
        if (!['ADMIN', 'SUPER_ADMIN'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'You do not have permission to upload logo',
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'No file uploaded',
            });
        }

        // Create uploads directory if it doesn't exist
        const uploadsDir = path.join(__dirname, '../../uploads/logos');
        try {
            await fs.mkdir(uploadsDir, { recursive: true });
        } catch (err) {
            console.error('Error creating uploads directory:', err);
        }

        // Generate unique filename
        const ext = path.extname(req.file.originalname);
        const filename = `logo-${tenantId}-${Date.now()}${ext}`;
        const filepath = path.join(uploadsDir, filename);

        // Save file
        await fs.writeFile(filepath, req.file.buffer);

        // Get old logo to delete
        const oldTenant = await prisma.tenant.findUnique({
            where: { id: tenantId },
            select: { logo: true },
        });

        // Update database
        const logoUrl = `/uploads/logos/${filename}`;
        const tenant = await prisma.tenant.update({
            where: { id: tenantId },
            data: { logo: logoUrl },
            select: {
                id: true,
                name: true,
                slug: true,
                logo: true,
            },
        });

        // Delete old logo file if exists
        if (oldTenant?.logo) {
            try {
                const oldFilePath = path.join(__dirname, '../../', oldTenant.logo);
                await fs.unlink(oldFilePath);
            } catch (err) {
                console.error('Error deleting old logo:', err);
            }
        }

        res.json({
            success: true,
            message: 'Logo uploaded successfully',
            data: { tenant },
        });
    } catch (error) {
        console.error('Upload logo error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to upload logo',
            error: error.message,
        });
    }
};

// Delete tenant logo
exports.deleteLogo = async (req, res) => {
    try {
        const { tenantId } = req;

        // Check permissions
        if (!['ADMIN', 'SUPER_ADMIN'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'You do not have permission to delete logo',
            });
        }

        const tenant = await prisma.tenant.findUnique({
            where: { id: tenantId },
            select: { logo: true },
        });

        if (!tenant?.logo) {
            return res.status(404).json({
                success: false,
                message: 'No logo found',
            });
        }

        // Delete file
        try {
            const filepath = path.join(__dirname, '../../', tenant.logo);
            await fs.unlink(filepath);
        } catch (err) {
            console.error('Error deleting logo file:', err);
        }

        // Update database
        const updatedTenant = await prisma.tenant.update({
            where: { id: tenantId },
            data: { logo: null },
            select: {
                id: true,
                name: true,
                slug: true,
                logo: true,
            },
        });

        res.json({
            success: true,
            message: 'Logo deleted successfully',
            data: { tenant: updatedTenant },
        });
    } catch (error) {
        console.error('Delete logo error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete logo',
            error: error.message,
        });
    }
};
