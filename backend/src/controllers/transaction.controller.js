const prisma = require('../config/database');

// Get all transactions with filters
exports.getTransactions = async (req, res) => {
    try {
        const { tenantId } = req.user;
        const {
            page = 1,
            limit = 10,
            type,
            category,
            paymentStatus,
            search,
            startDate,
            endDate,
            customerId
        } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const where = { tenantId };

        // Filters
        if (type) where.type = type;
        if (category) where.category = { contains: category, mode: 'insensitive' };
        if (paymentStatus) where.paymentStatus = paymentStatus;
        if (customerId) where.customerId = customerId;

        if (search) {
            where.OR = [
                { description: { contains: search, mode: 'insensitive' } },
                { referenceNo: { contains: search, mode: 'insensitive' } },
                { category: { contains: search, mode: 'insensitive' } },
            ];
        }

        if (startDate || endDate) {
            where.transactionDate = {};
            if (startDate) where.transactionDate.gte = new Date(startDate);
            if (endDate) where.transactionDate.lte = new Date(endDate);
        }

        const [transactions, total] = await Promise.all([
            prisma.transaction.findMany({
                where,
                include: {
                    createdBy: {
                        select: { id: true, firstName: true, lastName: true, email: true }
                    },
                    customer: {
                        select: { id: true, name: true, email: true, phone: true }
                    },
                    invoice: {
                        select: { id: true, invoiceNumber: true, total: true }
                    }
                },
                orderBy: { transactionDate: 'desc' },
                skip,
                take: parseInt(limit),
            }),
            prisma.transaction.count({ where }),
        ]);

        res.json({
            data: {
                transactions,
                pagination: {
                    total,
                    page: parseInt(page),
                    limit: parseInt(limit),
                    totalPages: Math.ceil(total / parseInt(limit)),
                },
            },
        });
    } catch (error) {
        console.error('Error fetching transactions:', error);
        res.status(500).json({ error: error.message });
    }
};

// Get transaction by ID
exports.getTransaction = async (req, res) => {
    try {
        const { tenantId } = req.user;
        const { id } = req.params;

        const transaction = await prisma.transaction.findFirst({
            where: { id, tenantId },
            include: {
                createdBy: {
                    select: { id: true, firstName: true, lastName: true, email: true }
                },
                customer: {
                    select: { id: true, name: true, email: true, phone: true, company: true }
                },
                invoice: {
                    select: { id: true, invoiceNumber: true, total: true, status: true }
                }
            },
        });

        if (!transaction) {
            return res.status(404).json({ error: 'Transaction not found' });
        }

        res.json({ data: transaction });
    } catch (error) {
        console.error('Error fetching transaction:', error);
        res.status(500).json({ error: error.message });
    }
};

// Create new transaction
exports.createTransaction = async (req, res) => {
    try {
        const { tenantId, id: userId } = req.user;
        const {
            type,
            category,
            description,
            amount,
            referenceNo,
            transactionDate,
            customerId,
            invoiceId,
            paymentMethod,
            paymentStatus,
            documentUrl,
            notes,
            tags,
        } = req.body;

        // Validation
        if (!type || !category || !description || !amount) {
            return res.status(400).json({
                error: 'Type, category, description, and amount are required'
            });
        }

        const transaction = await prisma.transaction.create({
            data: {
                tenantId,
                type,
                category,
                description,
                amount: parseFloat(amount),
                referenceNo,
                transactionDate: transactionDate ? new Date(transactionDate) : new Date(),
                customerId,
                invoiceId,
                paymentMethod,
                paymentStatus: paymentStatus || 'UNPAID',
                documentUrl,
                notes,
                tags: tags || [],
                createdById: userId,
            },
            include: {
                createdBy: {
                    select: { id: true, firstName: true, lastName: true, email: true }
                },
                customer: {
                    select: { id: true, name: true, email: true }
                },
            },
        });

        res.status(201).json({ data: transaction });
    } catch (error) {
        console.error('Error creating transaction:', error);
        res.status(500).json({ error: error.message });
    }
};

// Update transaction
exports.updateTransaction = async (req, res) => {
    try {
        const { tenantId } = req.user;
        const { id } = req.params;
        const {
            type,
            category,
            description,
            amount,
            referenceNo,
            transactionDate,
            customerId,
            invoiceId,
            paymentMethod,
            paymentStatus,
            documentUrl,
            notes,
            tags,
        } = req.body;

        const existing = await prisma.transaction.findFirst({
            where: { id, tenantId },
        });

        if (!existing) {
            return res.status(404).json({ error: 'Transaction not found' });
        }

        const transaction = await prisma.transaction.update({
            where: { id },
            data: {
                ...(type && { type }),
                ...(category && { category }),
                ...(description && { description }),
                ...(amount && { amount: parseFloat(amount) }),
                ...(referenceNo !== undefined && { referenceNo }),
                ...(transactionDate && { transactionDate: new Date(transactionDate) }),
                ...(customerId !== undefined && { customerId }),
                ...(invoiceId !== undefined && { invoiceId }),
                ...(paymentMethod !== undefined && { paymentMethod }),
                ...(paymentStatus && { paymentStatus }),
                ...(documentUrl !== undefined && { documentUrl }),
                ...(notes !== undefined && { notes }),
                ...(tags && { tags }),
            },
            include: {
                createdBy: {
                    select: { id: true, firstName: true, lastName: true, email: true }
                },
                customer: {
                    select: { id: true, name: true, email: true }
                },
            },
        });

        res.json({ data: transaction });
    } catch (error) {
        console.error('Error updating transaction:', error);
        res.status(500).json({ error: error.message });
    }
};

// Delete transaction
exports.deleteTransaction = async (req, res) => {
    try {
        const { tenantId } = req.user;
        const { id } = req.params;

        const transaction = await prisma.transaction.findFirst({
            where: { id, tenantId },
        });

        if (!transaction) {
            return res.status(404).json({ error: 'Transaction not found' });
        }

        await prisma.transaction.delete({ where: { id } });

        res.json({ message: 'Transaction deleted successfully' });
    } catch (error) {
        console.error('Error deleting transaction:', error);
        res.status(500).json({ error: error.message });
    }
};

// Get transaction summary/stats
exports.getSummary = async (req, res) => {
    try {
        const { tenantId } = req.user;
        const { startDate, endDate } = req.query;

        const where = { tenantId };

        if (startDate || endDate) {
            where.transactionDate = {};
            if (startDate) where.transactionDate.gte = new Date(startDate);
            if (endDate) where.transactionDate.lte = new Date(endDate);
        }

        const [
            totalIncome,
            totalExpense,
            paidTransactions,
            unpaidTransactions,
            incomeByCategory,
            expenseByCategory,
        ] = await Promise.all([
            prisma.transaction.aggregate({
                where: { ...where, type: 'INCOME' },
                _sum: { amount: true },
            }),
            prisma.transaction.aggregate({
                where: { ...where, type: 'EXPENSE' },
                _sum: { amount: true },
            }),
            prisma.transaction.count({
                where: { ...where, paymentStatus: 'PAID' },
            }),
            prisma.transaction.count({
                where: { ...where, paymentStatus: 'UNPAID' },
            }),
            prisma.transaction.groupBy({
                by: ['category'],
                where: { ...where, type: 'INCOME' },
                _sum: { amount: true },
                orderBy: { _sum: { amount: 'desc' } },
                take: 10,
            }),
            prisma.transaction.groupBy({
                by: ['category'],
                where: { ...where, type: 'EXPENSE' },
                _sum: { amount: true },
                orderBy: { _sum: { amount: 'desc' } },
                take: 10,
            }),
        ]);

        const income = totalIncome._sum.amount || 0;
        const expense = totalExpense._sum.amount || 0;
        const profit = income - expense;

        res.json({
            data: {
                totalIncome: income,
                totalExpense: expense,
                profit,
                profitMargin: income > 0 ? ((profit / income) * 100).toFixed(2) : 0,
                paidTransactions,
                unpaidTransactions,
                incomeByCategory: incomeByCategory.map(item => ({
                    category: item.category,
                    amount: item._sum.amount,
                })),
                expenseByCategory: expenseByCategory.map(item => ({
                    category: item.category,
                    amount: item._sum.amount,
                })),
            },
        });
    } catch (error) {
        console.error('Error fetching summary:', error);
        res.status(500).json({ error: error.message });
    }
};

// Get categories list
exports.getCategories = async (req, res) => {
    try {
        const { tenantId } = req.user;
        const { type } = req.query;

        const where = { tenantId };
        if (type) where.type = type;

        const categories = await prisma.transaction.groupBy({
            by: ['category'],
            where,
            _count: { category: true },
            orderBy: { _count: { category: 'desc' } },
        });

        res.json({
            data: categories.map(item => ({
                name: item.category,
                count: item._count.category,
            })),
        });
    } catch (error) {
        console.error('Error fetching categories:', error);
        res.status(500).json({ error: error.message });
    }
};
