const prisma = require('../config/database');

// Minimal CSV generator to avoid extra deps
const escapeCell = (val) => {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (str.includes('"') || str.includes(',') || str.includes('\n')) {
        return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
};

const toCsv = (rows, fields, filename, res) => {
    const header = fields.join(',');
    const body = rows.map(row => fields.map(f => escapeCell(row[f])).join(',')).join('\n');
    const csv = [header, body].filter(Boolean).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    return res.status(200).send(csv);
};

const resolveTenantFilter = (req) => {
    if (req.user.role === 'SUPER_ADMIN' && req.query.tenantId) {
        return req.query.tenantId;
    }
    return req.tenantId;
};

exports.exportLeads = async (req, res) => {
    try {
        const tenantId = resolveTenantFilter(req);
        const leads = await prisma.lead.findMany({
            where: { tenantId },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                phone: true,
                company: true,
                source: true,
                status: true,
                priority: true,
                score: true,
                tags: true,
                createdAt: true,
                updatedAt: true,
                assignedTo: { select: { firstName: true, lastName: true, email: true } },
            },
            orderBy: { createdAt: 'desc' },
        });

        const rows = leads.map((l) => ({
            name: `${l.firstName} ${l.lastName}`.trim(),
            email: l.email || '',
            phone: l.phone || '',
            company: l.company || '',
            source: l.source,
            status: l.status,
            priority: l.priority,
            score: l.score,
            tags: (l.tags || []).join(','),
            assignedTo: l.assignedTo ? `${l.assignedTo.firstName} ${l.assignedTo.lastName}`.trim() : '',
            assignedEmail: l.assignedTo?.email || '',
            createdAt: l.createdAt.toISOString(),
            updatedAt: l.updatedAt.toISOString(),
        }));

        return toCsv(rows, Object.keys(rows[0] || { name: 'name' }), 'leads.csv', res);
    } catch (error) {
        console.error('Export leads error:', error);
        return res.status(500).json({ success: false, message: 'Failed to export leads' });
    }
};

exports.exportOpportunities = async (req, res) => {
    try {
        const tenantId = resolveTenantFilter(req);
        const opportunities = await prisma.opportunity.findMany({
            where: { tenantId },
            select: {
                id: true,
                name: true,
                amount: true,
                stage: true,
                probability: true,
                closeDate: true,
                createdAt: true,
                updatedAt: true,
                customer: { select: { name: true } },
                assignedTo: { select: { firstName: true, lastName: true, email: true } },
            },
            orderBy: { createdAt: 'desc' },
        });

        const rows = opportunities.map((o) => ({
            name: o.name,
            customer: o.customer?.name || '',
            amount: o.amount || 0,
            stage: o.stage,
            probability: o.probability || 0,
            closeDate: o.closeDate ? o.closeDate.toISOString().split('T')[0] : '',
            assignedTo: o.assignedTo ? `${o.assignedTo.firstName} ${o.assignedTo.lastName}`.trim() : '',
            assignedEmail: o.assignedTo?.email || '',
            createdAt: o.createdAt.toISOString(),
            updatedAt: o.updatedAt.toISOString(),
        }));

        return toCsv(rows, Object.keys(rows[0] || { name: 'name' }), 'opportunities.csv', res);
    } catch (error) {
        console.error('Export opportunities error:', error);
        return res.status(500).json({ success: false, message: 'Failed to export opportunities' });
    }
};

exports.exportTasks = async (req, res) => {
    try {
        const tenantId = resolveTenantFilter(req);
        const tasks = await prisma.task.findMany({
            where: { tenantId },
            select: {
                id: true,
                title: true,
                description: true,
                status: true,
                priority: true,
                dueDate: true,
                createdAt: true,
                updatedAt: true,
                assignedTo: { select: { firstName: true, lastName: true, email: true } },
                createdBy: { select: { firstName: true, lastName: true, email: true } },
            },
            orderBy: { createdAt: 'desc' },
        });

        const rows = tasks.map((t) => ({
            title: t.title,
            description: t.description || '',
            status: t.status,
            priority: t.priority || '',
            dueDate: t.dueDate ? t.dueDate.toISOString().split('T')[0] : '',
            assignedTo: t.assignedTo ? `${t.assignedTo.firstName} ${t.assignedTo.lastName}`.trim() : '',
            assignedEmail: t.assignedTo?.email || '',
            createdBy: t.createdBy ? `${t.createdBy.firstName} ${t.createdBy.lastName}`.trim() : '',
            createdByEmail: t.createdBy?.email || '',
            createdAt: t.createdAt.toISOString(),
            updatedAt: t.updatedAt.toISOString(),
        }));

        return toCsv(rows, Object.keys(rows[0] || { title: 'title' }), 'tasks.csv', res);
    } catch (error) {
        console.error('Export tasks error:', error);
        return res.status(500).json({ success: false, message: 'Failed to export tasks' });
    }
};

exports.exportFinance = async (req, res) => {
    try {
        const tenantId = resolveTenantFilter(req);
        const transactions = await prisma.transaction.findMany({
            where: { tenantId },
            select: {
                id: true,
                type: true,
                category: true,
                amount: true,
                paymentStatus: true,
                transactionDate: true,
                notes: true,
                createdAt: true,
                updatedAt: true,
                createdBy: { select: { firstName: true, lastName: true, email: true } },
            },
            orderBy: { transactionDate: 'desc' },
        });

        const rows = transactions.map((t) => ({
            type: t.type,
            category: t.category || '',
            amount: t.amount || 0,
            paymentStatus: t.paymentStatus || '',
            transactionDate: t.transactionDate ? t.transactionDate.toISOString().split('T')[0] : '',
            notes: t.notes || '',
            createdBy: t.createdBy ? `${t.createdBy.firstName} ${t.createdBy.lastName}`.trim() : '',
            createdByEmail: t.createdBy?.email || '',
            createdAt: t.createdAt.toISOString(),
            updatedAt: t.updatedAt.toISOString(),
        }));

        return toCsv(rows, Object.keys(rows[0] || { type: 'type' }), 'finance.csv', res);
    } catch (error) {
        console.error('Export finance error:', error);
        return res.status(500).json({ success: false, message: 'Failed to export finance data' });
    }
};

exports.exportStaffPerformance = async (req, res) => {
    try {
        const tenantId = resolveTenantFilter(req);
        const users = await prisma.user.findMany({
            where: { tenantId, role: { in: ['ADMIN', 'MANAGER', 'SALES_REP', 'EMPLOYEE', 'STAFF'] } },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                role: true,
            },
        });

        const [leadCounts, wonLeadCounts, taskDoneCounts, oppWonCounts] = await Promise.all([
            prisma.lead.groupBy({ where: { tenantId }, by: ['assignedToId'], _count: { _all: true } }),
            prisma.lead.groupBy({ where: { tenantId, status: 'WON' }, by: ['assignedToId'], _count: { _all: true } }),
            prisma.task.groupBy({ where: { tenantId, status: 'DONE' }, by: ['assignedToId'], _count: { _all: true } }),
            prisma.opportunity.groupBy({ where: { tenantId, stage: 'CLOSED_WON' }, by: ['assignedToId'], _count: { _all: true } }),
        ]);

        const toMap = (arr) => arr.reduce((acc, item) => {
            const key = item.assignedToId || 'unassigned';
            acc[key] = item._count?._all || 0;
            return acc;
        }, {});

        const leadsMap = toMap(leadCounts);
        const leadsWonMap = toMap(wonLeadCounts);
        const tasksDoneMap = toMap(taskDoneCounts);
        const oppWonMap = toMap(oppWonCounts);

        const rows = users.map((u) => ({
            name: `${u.firstName} ${u.lastName}`.trim(),
            email: u.email,
            role: u.role,
            leadsAssigned: leadsMap[u.id] || 0,
            leadsWon: leadsWonMap[u.id] || 0,
            opportunitiesWon: oppWonMap[u.id] || 0,
            tasksCompleted: tasksDoneMap[u.id] || 0,
        }));

        return toCsv(rows, Object.keys(rows[0] || { name: 'name' }), 'staff-performance.csv', res);
    } catch (error) {
        console.error('Export staff performance error:', error);
        return res.status(500).json({ success: false, message: 'Failed to export staff performance' });
    }
};
