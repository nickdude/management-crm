const prisma = require('../config/database');
const PDFService = require('../services/pdf.service');

// Generate invoice number
const generateInvoiceNumber = async (tenantId) => {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = String(date.getMonth() + 1).padStart(2, '0');

    const count = await prisma.invoice.count({
        where: { tenantId }
    });

    return `INV-${year}${month}-${String(count + 1).padStart(4, '0')}`;
};

// Create invoice
const createInvoice = async (req, res) => {
    try {
        const { tenantId, user } = req;
        const { customerId, orderId, items, type = 'INVOICE', dueDate, notes } = req.body;

        if (!customerId) {
            return res.status(400).json({
                success: false,
                message: 'Customer ID is required'
            });
        }

        if (!items || items.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Invoice must have at least one item'
            });
        }

        // Generate invoice number
        const invoiceNumber = await generateInvoiceNumber(tenantId);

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

        // Create invoice with items
        const invoice = await prisma.invoice.create({
            data: {
                tenantId,
                invoiceNumber,
                type,
                status: 'DRAFT',
                customerId,
                orderId: orderId || null,
                subtotal,
                taxAmount,
                discount: 0,
                total,
                paymentStatus: 'UNPAID',
                paidAmount: 0,
                dueAmount: total,
                invoiceDate: new Date(),
                dueDate: dueDate ? new Date(dueDate) : null,
                notes,
                items: {
                    create: processedItems.map((item) => ({
                        description: item.description,
                        quantity: item.quantity,
                        unitPrice: item.unitPrice,
                        taxRate: item.taxRate || 0,
                        discount: item.discount || 0,
                        total: item.total,
                        productId: item.productId || null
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
                customer: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        phone: true
                    }
                }
            }
        });

        res.status(201).json({
            success: true,
            message: 'Invoice created successfully',
            data: invoice
        });
    } catch (error) {
        console.error('Create invoice error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create invoice',
            error: error.message
        });
    }
};

// Get all invoices
const getInvoices = async (req, res) => {
    try {
        const { tenantId } = req;
        const { page = 1, limit = 10, status, paymentStatus, customerId, fromDate, toDate } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const whereClause = { tenantId };
        if (status) whereClause.status = status;
        if (paymentStatus) whereClause.paymentStatus = paymentStatus;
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

        const [invoices, total] = await Promise.all([
            prisma.invoice.findMany({
                where: whereClause,
                include: {
                    items: true,
                    customer: {
                        select: {
                            id: true,
                            name: true,
                            email: true
                        }
                    }
                },
                skip,
                take: parseInt(limit),
                orderBy: { createdAt: 'desc' }
            }),
            prisma.invoice.count({ where: whereClause })
        ]);

        res.json({
            success: true,
            data: invoices,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / parseInt(limit))
            }
        });
    } catch (error) {
        console.error('Get invoices error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch invoices',
            error: error.message
        });
    }
};

// Get invoice by ID
const getInvoice = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;

        const invoice = await prisma.invoice.findFirst({
            where: { id, tenantId },
            include: {
                items: {
                    include: {
                        product: true
                    }
                },
                customer: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        phone: true,
                        company: true,
                        billingAddress: true,
                        shippingAddress: true
                    }
                },
                order: {
                    select: {
                        id: true,
                        orderNumber: true
                    }
                }
            }
        });

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: 'Invoice not found'
            });
        }

        res.json({
            success: true,
            data: invoice
        });
    } catch (error) {
        console.error('Get invoice error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch invoice',
            error: error.message
        });
    }
};

// Update invoice
const updateInvoice = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;
        const { items, status, dueDate } = req.body;

        const invoice = await prisma.invoice.findFirst({
            where: { id, tenantId }
        });

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: 'Invoice not found'
            });
        }

        const updateData = {
            status: status || invoice.status,
            dueDate: dueDate ? new Date(dueDate) : invoice.dueDate
        };

        // Update items if provided
        if (items && items.length > 0) {
            // Delete existing items
            await prisma.invoiceItem.deleteMany({
                where: { invoiceId: id }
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
            updateData.dueAmount = (subtotal + taxAmount) - (invoice.paidAmount || 0);
        }

        const updated = await prisma.invoice.update({
            where: { id },
            data: updateData,
            include: {
                items: {
                    include: {
                        product: true
                    }
                },
                customer: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                }
            }
        });

        // If items were provided, create new ones
        if (items && items.length > 0) {
            await prisma.invoiceItem.createMany({
                data: items.map((item) => {
                    const itemSubtotal = item.quantity * item.unitPrice;
                    const itemDiscount = (itemSubtotal * (item.discount || 0)) / 100;
                    const taxableAmount = itemSubtotal - itemDiscount;
                    const itemTax = (taxableAmount * (item.taxRate || 0)) / 100;

                    return {
                        invoiceId: id,
                        description: item.description,
                        quantity: item.quantity,
                        unitPrice: item.unitPrice,
                        taxRate: item.taxRate || 0,
                        discount: item.discount || 0,
                        total: taxableAmount + itemTax,
                        productId: item.productId || null
                    };
                })
            });
        }

        res.json({
            success: true,
            message: 'Invoice updated successfully',
            data: updated
        });
    } catch (error) {
        console.error('Update invoice error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update invoice',
            error: error.message
        });
    }
};

// Record payment
const recordPayment = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;
        const { amount, paymentStatus = 'PAID' } = req.body;

        if (!amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Valid payment amount is required'
            });
        }

        const invoice = await prisma.invoice.findFirst({
            where: { id, tenantId }
        });

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: 'Invoice not found'
            });
        }

        const newPaidAmount = invoice.paidAmount + amount;
        const newDueAmount = Math.max(0, invoice.total - newPaidAmount);
        const finalPaymentStatus = newDueAmount === 0 ? 'PAID' : 'UNPAID';

        const updated = await prisma.invoice.update({
            where: { id },
            data: {
                paidAmount: newPaidAmount,
                dueAmount: newDueAmount,
                paymentStatus: finalPaymentStatus
            },
            include: {
                items: true,
                customer: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                }
            }
        });

        res.json({
            success: true,
            message: 'Payment recorded successfully',
            data: updated
        });
    } catch (error) {
        console.error('Record payment error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to record payment',
            error: error.message
        });
    }
};

// Update invoice status
const updateInvoiceStatus = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;
        const { status } = req.body;

        const invoice = await prisma.invoice.findFirst({
            where: { id, tenantId }
        });

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: 'Invoice not found'
            });
        }

        const updated = await prisma.invoice.update({
            where: { id },
            data: { status },
            include: {
                items: true,
                customer: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            }
        });

        res.json({
            success: true,
            message: `Invoice status updated to ${status}`,
            data: updated
        });
    } catch (error) {
        console.error('Update invoice status error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update invoice status',
            error: error.message
        });
    }
};

// Delete invoice
const deleteInvoice = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;

        const invoice = await prisma.invoice.findFirst({
            where: { id, tenantId }
        });

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: 'Invoice not found'
            });
        }

        if (invoice.status !== 'DRAFT') {
            return res.status(400).json({
                success: false,
                message: 'Only draft invoices can be deleted'
            });
        }

        await prisma.invoice.delete({
            where: { id }
        });

        res.json({
            success: true,
            message: 'Invoice deleted successfully'
        });
    } catch (error) {
        console.error('Delete invoice error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete invoice',
            error: error.message
        });
    }
};

// Generate PDF
const generatePDF = async (req, res) => {
    try {
        const { id } = req.params;
        const { tenantId } = req;

        // Fetch invoice with all relations
        const invoice = await prisma.invoice.findFirst({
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

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: 'Invoice not found'
            });
        }

        // Fetch tenant details
        const tenant = await prisma.tenant.findUnique({
            where: { id: tenantId }
        });

        // Generate PDF
        const pdfBuffer = await PDFService.generateInvoicePDF(invoice, tenant);

        // Set response headers
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=invoice-${invoice.invoiceNumber}.pdf`);
        res.setHeader('Content-Length', pdfBuffer.length);

        // Send PDF
        res.send(pdfBuffer);
    } catch (error) {
        console.error('Generate invoice PDF error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to generate PDF'
        });
    }
};

module.exports = {
    createInvoice,
    getInvoices,
    getInvoice,
    updateInvoice,
    recordPayment,
    updateInvoiceStatus,
    deleteInvoice,
    generatePDF
};
