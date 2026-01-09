const prisma = require('../config/database');

// Get all customers
const getCustomers = async (req, res) => {
    try {
        const { tenantId } = req;
        const { page = 1, limit = 10, search = '' } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const whereClause = {
            tenantId,
            ...(search && {
                OR: [
                    { name: { contains: search, mode: 'insensitive' } },
                    { email: { contains: search, mode: 'insensitive' } },
                    { phone: { contains: search, mode: 'insensitive' } },
                    { company: { contains: search, mode: 'insensitive' } }
                ]
            })
        };

        const [customers, total] = await Promise.all([
            prisma.customer.findMany({
                where: whereClause,
                include: {
                    quotations: { select: { id: true } },
                    invoices: { select: { id: true } },
                    orders: { select: { id: true } }
                },
                orderBy: { createdAt: 'desc' },
                skip,
                take: parseInt(limit)
            }),
            prisma.customer.count({ where: whereClause })
        ]);

        const pages = Math.ceil(total / parseInt(limit));

        const formattedCustomers = customers.map(customer => {
            const { quotations, invoices, orders, ...rest } = customer;
            return {
                ...rest,
                quotationCount: quotations.length,
                invoiceCount: invoices.length,
                orderCount: orders.length
            };
        });

        res.status(200).json({
            success: true,
            data: {
                customers: formattedCustomers,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages
                }
            }
        });
    } catch (error) {
        console.error('Get customers error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch customers',
            error: error.message
        });
    }
};

// Get customer by ID
const getCustomer = async (req, res) => {
    try {
        const { id } = req.params;
        const { tenantId } = req;

        const customer = await prisma.customer.findFirst({
            where: {
                id,
                tenantId
            },
            include: {
                quotations: {
                    select: {
                        id: true,
                        quotationNumber: true,
                        total: true,
                        status: true,
                        createdAt: true
                    }
                },
                invoices: {
                    select: {
                        id: true,
                        invoiceNumber: true,
                        total: true,
                        status: true,
                        paymentStatus: true,
                        createdAt: true
                    }
                },
                orders: {
                    select: {
                        id: true,
                        orderNumber: true,
                        total: true,
                        status: true,
                        createdAt: true
                    }
                }
            }
        });

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: 'Customer not found'
            });
        }

        res.status(200).json({
            success: true,
            data: {
                customer
            }
        });
    } catch (error) {
        console.error('Get customer error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch customer',
            error: error.message
        });
    }
};

// Create customer
const createCustomer = async (req, res) => {
    try {
        const { tenantId } = req;
        const { name, email, phone, company, gstin, billingAddress, shippingAddress, creditLimit } = req.body;

        // Validate required fields
        if (!name || !phone) {
            return res.status(400).json({
                success: false,
                message: 'Name and phone are required'
            });
        }

        // Check if customer with same email already exists
        if (email) {
            const existingCustomer = await prisma.customer.findFirst({
                where: { email, tenantId }
            });
            if (existingCustomer) {
                return res.status(400).json({
                    success: false,
                    message: 'Customer with this email already exists'
                });
            }
        }

        const customer = await prisma.customer.create({
            data: {
                tenantId,
                name,
                email: email || null,
                phone,
                company: company || null,
                gstin: gstin || null,
                billingAddress: billingAddress || null,
                shippingAddress: shippingAddress || null,
                creditLimit: parseFloat(creditLimit) || 0
            },
            include: {
                quotations: { select: { id: true } },
                invoices: { select: { id: true } },
                orders: { select: { id: true } }
            }
        });

        res.status(201).json({
            success: true,
            message: 'Customer created successfully',
            data: customer
        });
    } catch (error) {
        console.error('Create customer error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create customer',
            error: error.message
        });
    }
};

// Update customer
const updateCustomer = async (req, res) => {
    try {
        const { id } = req.params;
        const { tenantId } = req;
        const { name, email, phone, company, gstin, billingAddress, shippingAddress, creditLimit } = req.body;

        // Check if customer exists
        const customer = await prisma.customer.findFirst({
            where: { id, tenantId }
        });

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: 'Customer not found'
            });
        }

        // Check if email is being changed and if new email already exists
        if (email && email !== customer.email) {
            const existingCustomer = await prisma.customer.findFirst({
                where: { email, tenantId, id: { not: id } }
            });
            if (existingCustomer) {
                return res.status(400).json({
                    success: false,
                    message: 'Customer with this email already exists'
                });
            }
        }

        const updatedCustomer = await prisma.customer.update({
            where: { id },
            data: {
                ...(name && { name }),
                ...(email !== undefined && { email: email || null }),
                ...(phone && { phone }),
                ...(company !== undefined && { company: company || null }),
                ...(gstin !== undefined && { gstin: gstin || null }),
                ...(billingAddress !== undefined && { billingAddress: billingAddress || null }),
                ...(shippingAddress !== undefined && { shippingAddress: shippingAddress || null }),
                ...(creditLimit !== undefined && { creditLimit: parseFloat(creditLimit) || 0 })
            },
            include: {
                quotations: { select: { id: true } },
                invoices: { select: { id: true } },
                orders: { select: { id: true } }
            }
        });

        res.status(200).json({
            success: true,
            message: 'Customer updated successfully',
            data: updatedCustomer
        });
    } catch (error) {
        console.error('Update customer error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update customer',
            error: error.message
        });
    }
};

// Delete customer
const deleteCustomer = async (req, res) => {
    try {
        const { id } = req.params;
        const { tenantId } = req;

        // Check if customer exists
        const customer = await prisma.customer.findFirst({
            where: { id, tenantId }
        });

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: 'Customer not found'
            });
        }

        // Check if customer has related records
        const [quotationCount, invoiceCount, orderCount] = await Promise.all([
            prisma.quotation.count({ where: { customerId: id } }),
            prisma.invoice.count({ where: { customerId: id } }),
            prisma.order.count({ where: { customerId: id } })
        ]);

        if (quotationCount > 0 || invoiceCount > 0 || orderCount > 0) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete customer with existing quotations, invoices, or orders'
            });
        }

        await prisma.customer.delete({
            where: { id }
        });

        res.status(200).json({
            success: true,
            message: 'Customer deleted successfully'
        });
    } catch (error) {
        console.error('Delete customer error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete customer',
            error: error.message
        });
    }
};

// Import customers from file
const importCustomers = async (req, res) => {
    try {
        const { tenantId, user } = req;

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'No file uploaded'
            });
        }

        const file = req.file;
        let rows = [];
        const errors = [];

        try {
            const Papa = require('papaparse');
            const XLSX = require('xlsx');

            let data = file.buffer.toString('utf-8');

            const parseResult = Papa.parse(data, {
                header: true,
                skipEmptyLines: true,
                dynamicTyping: false
            });

            if (parseResult.errors && parseResult.errors.length > 0) {
                const workbook = XLSX.read(file.buffer, { type: 'buffer' });
                const worksheet = workbook.Sheets[workbook.SheetNames[0]];
                rows = XLSX.utils.sheet_to_json(worksheet);
            } else {
                rows = parseResult.data;
            }
        } catch (parseError) {
            return res.status(400).json({
                success: false,
                message: 'Invalid file format. Please use CSV or Excel files.',
                error: parseError.message
            });
        }

        if (!rows || rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'File is empty'
            });
        }

        if (rows.length > 5000) {
            return res.status(400).json({
                success: false,
                message: 'File contains more than 5000 rows. Please split into smaller files.'
            });
        }

        let importedCount = 0;
        let failedCount = 0;

        for (let idx = 0; idx < rows.length; idx++) {
            try {
                const row = rows[idx];
                const rowNumber = idx + 2;

                if (!row.name || !row.name.toString().trim()) {
                    errors.push({
                        row: rowNumber,
                        message: 'name is required'
                    });
                    failedCount++;
                    continue;
                }

                // Check for duplicates (email)
                if (row.email) {
                    const existing = await prisma.customer.findFirst({
                        where: {
                            tenantId,
                            email: row.email.toString().trim()
                        }
                    });

                    if (existing) {
                        errors.push({
                            row: rowNumber,
                            message: `Customer with email "${row.email}" already exists`
                        });
                        failedCount++;
                        continue;
                    }
                }

                const customer = await prisma.customer.create({
                    data: {
                        tenantId,
                        name: row.name.toString().trim(),
                        email: row.email ? row.email.toString().trim() : null,
                        phone: row.phone ? row.phone.toString().trim() : null,
                        website: row.website ? row.website.toString().trim() : null,
                        industry: row.industry ? row.industry.toString().trim() : null,
                        employees: row.employees ? parseInt(row.employees) : null,
                        annualRevenue: row.annualRevenue ? parseFloat(row.annualRevenue) : null,
                        country: row.country ? row.country.toString().trim() : null,
                        state: row.state ? row.state.toString().trim() : null,
                        city: row.city ? row.city.toString().trim() : null,
                        address: row.address ? row.address.toString().trim() : null,
                        notes: row.notes ? row.notes.toString().trim() : null,
                        createdById: user.id
                    }
                });

                importedCount++;
            } catch (rowError) {
                console.error(`Error processing row ${idx + 2}:`, rowError);
                errors.push({
                    row: idx + 2,
                    message: rowError.message || 'Failed to process row'
                });
                failedCount++;
            }
        }

        res.json({
            success: true,
            message: `Import completed. ${importedCount} accounts imported, ${failedCount} failed`,
            data: {
                totalProcessed: rows.length,
                importedCount,
                failedCount,
                errors: errors.slice(0, 100)
            }
        });
    } catch (error) {
        console.error('Import customers error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to import accounts',
            error: error.message
        });
    }
};

module.exports = {
    getCustomers,
    getCustomer,
    createCustomer,
    updateCustomer,
    deleteCustomer,
    importCustomers
};
