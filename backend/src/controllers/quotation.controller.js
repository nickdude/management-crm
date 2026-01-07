const prisma = require('../config/database');
const { v4: uuid } = require('uuid');
const PDFService = require('../services/pdf.service');

// Generate quotation number
const generateQuotationNumber = async (tenantId) => {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = String(date.getMonth() + 1).padStart(2, '0');

    const count = await prisma.quotation.count({
        where: { tenantId }
    });

    return `QT-${year}${month}-${String(count + 1).padStart(4, '0')}`;
};

// Create quotation
const createQuotation = async (req, res) => {
    try {
        const { tenantId, user } = req;
        const { customerId, items, termsConditions, notes, validUntil } = req.body;

        // Validate required fields
        if (!customerId) {
            return res.status(400).json({
                success: false,
                message: 'Customer is required'
            });
        }

        if (!items || items.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Quotation must have at least one item'
            });
        }

        // Generate quotation number
        const quotationNumber = await generateQuotationNumber(tenantId);

        // Calculate totals
        let subtotal = 0;
        let taxAmount = 0;

        const processedItems = items.map((item) => {
            const itemSubtotal = item.quantity * item.unitPrice;
            const itemDiscount = (itemSubtotal * (item.discount || 0)) / 100;
            const taxableAmount = itemSubtotal - itemDiscount;
            const itemTax = (taxableAmount * (item.taxRate || 0)) / 100;
            const itemTotal = taxableAmount + itemTax;

            subtotal += itemSubtotal - itemDiscount;
            taxAmount += itemTax;

            return {
                ...item,
                total: itemTotal
            };
        });

        const total = subtotal + taxAmount;

        // Create quotation with items
        const quotation = await prisma.quotation.create({
            data: {
                tenantId,
                quotationNumber,
                status: 'DRAFT',
                customerId,
                subtotal,
                taxAmount,
                discount: 0,
                total,
                termsConditions,
                notes,
                validUntil: validUntil ? new Date(validUntil) : null,
                createdById: user.id,
                items: {
                    create: processedItems.map((item) => ({
                        description: item.description,
                        quantity: item.quantity,
                        unitPrice: item.unitPrice,
                        taxRate: item.taxRate || 0,
                        discount: item.discount || 0,
                        total: item.total,
                        productId: item.productId || null,
                        isOptional: item.isOptional || false
                    }))
                }
            },
            include: {
                items: {
                    include: {
                        product: {
                            select: {
                                id: true,
                                name: true
                            }
                        }
                    }
                },
                createdBy: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true
                    }
                },
                lead: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                        company: true
                    }
                }
            }
        });

        res.status(201).json({
            success: true,
            message: 'Quotation created successfully',
            data: quotation
        });
    } catch (error) {
        console.error('Create quotation error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create quotation',
            error: error.message
        });
    }
};

// Get all quotations
const getQuotations = async (req, res) => {
    try {
        const { tenantId } = req;
        const { page = 1, limit = 10, status, customerId, fromDate, toDate } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const whereClause = { tenantId };
        if (status) whereClause.status = status;
        if (customerId) whereClause.customerId = customerId;

        // Add date range filtering
        if (fromDate || toDate) {
            whereClause.createdAt = {};
            if (fromDate) {
                whereClause.createdAt.gte = new Date(fromDate);
            }
            if (toDate) {
                const toDateObj = new Date(toDate);
                toDateObj.setHours(23, 59, 59, 999);
                whereClause.createdAt.lte = toDateObj;
            }
        }

        const [quotations, total] = await Promise.all([
            prisma.quotation.findMany({
                where: whereClause,
                include: {
                    items: true,
                    createdBy: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true
                        }
                    },
                    customer: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            company: true
                        }
                    }
                },
                skip,
                take: parseInt(limit),
                orderBy: { createdAt: 'desc' }
            }),
            prisma.quotation.count({ where: whereClause })
        ]);

        res.json({
            success: true,
            data: quotations,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / parseInt(limit))
            }
        });
    } catch (error) {
        console.error('Get quotations error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch quotations',
            error: error.message
        });
    }
};

// Get quotation by ID
const getQuotation = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;

        const quotation = await prisma.quotation.findFirst({
            where: { id, tenantId },
            include: {
                items: {
                    include: {
                        product: true
                    }
                },
                createdBy: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true
                    }
                },
                customer: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        phone: true,
                        company: true
                    }
                },
                order: {
                    select: {
                        id: true,
                        orderNumber: true,
                        status: true
                    }
                }
            }
        });

        if (!quotation) {
            return res.status(404).json({
                success: false,
                message: 'Quotation not found'
            });
        }

        res.json({
            success: true,
            data: quotation
        });
    } catch (error) {
        console.error('Get quotation error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch quotation',
            error: error.message
        });
    }
};

// Update quotation
const updateQuotation = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;
        const { items, status, termsConditions, notes, validUntil } = req.body;

        const quotation = await prisma.quotation.findFirst({
            where: { id, tenantId }
        });

        if (!quotation) {
            return res.status(404).json({
                success: false,
                message: 'Quotation not found'
            });
        }

        // If status is being changed to SENT, mark sentAt
        const updateData = {
            status: status || quotation.status,
            termsConditions: termsConditions !== undefined ? termsConditions : quotation.termsConditions,
            notes: notes !== undefined ? notes : quotation.notes,
            validUntil: validUntil ? new Date(validUntil) : quotation.validUntil,
            ...(status === 'SENT' && !quotation.sentAt && { sentAt: new Date() })
        };

        // Update items if provided
        if (items && items.length > 0) {
            // Delete existing items
            await prisma.quotationItem.deleteMany({
                where: { quotationId: id }
            });

            // Calculate new totals
            let subtotal = 0;
            let taxAmount = 0;

            items.forEach((item) => {
                const itemSubtotal = item.quantity * item.unitPrice;
                const itemDiscount = (itemSubtotal * (item.discount || 0)) / 100;
                const taxableAmount = itemSubtotal - itemDiscount;
                const itemTax = (taxableAmount * (item.taxRate || 0)) / 100;

                subtotal += itemSubtotal - itemDiscount;
                taxAmount += itemTax;
            });

            updateData.subtotal = subtotal;
            updateData.taxAmount = taxAmount;
            updateData.total = subtotal + taxAmount;
        }

        const updated = await prisma.quotation.update({
            where: { id },
            data: updateData,
            include: {
                items: {
                    include: {
                        product: true
                    }
                },
                createdBy: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true
                    }
                }
            }
        });

        // If items were provided, create new ones
        if (items && items.length > 0) {
            await prisma.quotationItem.createMany({
                data: items.map((item) => {
                    const itemSubtotal = item.quantity * item.unitPrice;
                    const itemDiscount = (itemSubtotal * (item.discount || 0)) / 100;
                    const taxableAmount = itemSubtotal - itemDiscount;
                    const itemTax = (taxableAmount * (item.taxRate || 0)) / 100;

                    return {
                        quotationId: id,
                        description: item.description,
                        quantity: item.quantity,
                        unitPrice: item.unitPrice,
                        taxRate: item.taxRate || 0,
                        discount: item.discount || 0,
                        total: taxableAmount + itemTax,
                        productId: item.productId || null,
                        isOptional: item.isOptional || false
                    };
                })
            });
        }

        res.json({
            success: true,
            message: 'Quotation updated successfully',
            data: updated
        });
    } catch (error) {
        console.error('Update quotation error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update quotation',
            error: error.message
        });
    }
};

// Update quotation status
const updateQuotationStatus = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;
        const { status } = req.body;

        const quotation = await prisma.quotation.findFirst({
            where: { id, tenantId }
        });

        if (!quotation) {
            return res.status(404).json({
                success: false,
                message: 'Quotation not found'
            });
        }

        const updateData = { status };

        // Add timestamp based on status
        if (status === 'SENT' && !quotation.sentAt) updateData.sentAt = new Date();
        if (status === 'VIEWED' && !quotation.viewedAt) updateData.viewedAt = new Date();
        if (status === 'ACCEPTED' && !quotation.acceptedAt) updateData.acceptedAt = new Date();
        if (status === 'REJECTED' && !quotation.rejectedAt) updateData.rejectedAt = new Date();

        const updated = await prisma.quotation.update({
            where: { id },
            data: updateData,
            include: {
                items: true,
                createdBy: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true
                    }
                }
            }
        });

        res.json({
            success: true,
            message: `Quotation status updated to ${status}`,
            data: updated
        });
    } catch (error) {
        console.error('Update quotation status error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update quotation status',
            error: error.message
        });
    }
};

// Delete quotation
const deleteQuotation = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;

        const quotation = await prisma.quotation.findFirst({
            where: { id, tenantId }
        });

        if (!quotation) {
            return res.status(404).json({
                success: false,
                message: 'Quotation not found'
            });
        }

        if (quotation.status !== 'DRAFT') {
            return res.status(400).json({
                success: false,
                message: 'Only draft quotations can be deleted'
            });
        }

        await prisma.quotation.delete({
            where: { id }
        });

        res.json({
            success: true,
            message: 'Quotation deleted successfully'
        });
    } catch (error) {
        console.error('Delete quotation error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete quotation',
            error: error.message
        });
    }
};

// Generate PDF
const generatePDF = async (req, res) => {
    try {
        const { id } = req.params;
        const { tenantId } = req;

        // Fetch quotation with all relations
        const quotation = await prisma.quotation.findFirst({
            where: { id, tenantId },
            include: {
                customer: true,
                items: {
                    include: {
                        product: true
                    }
                }
            }
        });

        if (!quotation) {
            return res.status(404).json({
                success: false,
                message: 'Quotation not found'
            });
        }

        // Fetch tenant details
        const tenant = await prisma.tenant.findUnique({
            where: { id: tenantId }
        });

        // Generate PDF
        const pdfBuffer = await PDFService.generateQuotationPDF(quotation, tenant);

        // Set response headers
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=quotation-${quotation.quotationNumber}.pdf`);
        res.setHeader('Content-Length', pdfBuffer.length);

        // Send PDF
        res.send(pdfBuffer);
    } catch (error) {
        console.error('Generate quotation PDF error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to generate PDF'
        });
    }
};

module.exports = {
    createQuotation,
    getQuotations,
    getQuotation,
    updateQuotation,
    updateQuotationStatus,
    deleteQuotation,
    generatePDF
};
