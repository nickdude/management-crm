const prisma = require('../config/database');
const NotificationService = require('../services/notification.service');

const logTaskActivity = async ({ tenantId, userId, title, description, taskId, type = 'NOTE' }) => {
    try {
        await prisma.activity.create({
            data: {
                tenantId,
                type,
                title,
                description,
                taskId,
                userId
            }
        });
    } catch (err) {
        console.error('Task activity log failed:', err.message);
    }
};

// List tasks with filters and pagination
const getTasks = async (req, res) => {
    try {
        const { tenantId, user } = req;
        const {
            page = 1,
            limit = 20,
            status,
            priority,
            assignedToId,
            search,
            leadId,
            opportunityId,
        } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const where = {
            tenantId,
            ...(status ? { status } : {}),
            ...(priority ? { priority } : {}),
            ...(assignedToId ? { assignedToId } : {}),
            ...(leadId ? { leadId } : {}),
            ...(opportunityId ? { opportunityId } : {}),
            ...(search
                ? {
                    OR: [
                        { title: { contains: search, mode: 'insensitive' } },
                        { description: { contains: search, mode: 'insensitive' } },
                        { tags: { has: search } }
                    ]
                }
                : {}),
        };

        const [tasks, total] = await Promise.all([
            prisma.task.findMany({
                where,
                skip,
                take: parseInt(limit),
                include: {
                    assignedTo: {
                        select: { id: true, firstName: true, lastName: true, email: true, avatar: true }
                    },
                    createdBy: {
                        select: { id: true, firstName: true, lastName: true }
                    },
                    activities: {
                        include: {
                            user: {
                                select: { firstName: true, lastName: true }
                            }
                        },
                        orderBy: { createdAt: 'desc' }
                    }
                },
                orderBy: { createdAt: 'desc' }
            }),
            prisma.task.count({ where })
        ]);

        return res.json({
            success: true,
            data: {
                tasks,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / parseInt(limit))
                }
            }
        });
    } catch (error) {
        console.error('Get tasks error:', error);
        return res.status(500).json({ success: false, message: 'Failed to fetch tasks', error: error.message });
    }
};

// Single task
const getTask = async (req, res) => {
    try {
        const { id } = req.params;
        const { tenantId } = req;

        const task = await prisma.task.findFirst({
            where: { id, tenantId },
            include: {
                assignedTo: { select: { id: true, firstName: true, lastName: true, email: true, avatar: true } },
                createdBy: { select: { id: true, firstName: true, lastName: true } },
                activities: {
                    include: {
                        user: {
                            select: { firstName: true, lastName: true }
                        }
                    },
                    orderBy: { createdAt: 'desc' }
                }
            }
        });

        if (!task) {
            return res.status(404).json({ success: false, message: 'Task not found' });
        }

        return res.json({ success: true, data: { task } });
    } catch (error) {
        console.error('Get task error:', error);
        return res.status(500).json({ success: false, message: 'Failed to fetch task', error: error.message });
    }
};

// Create
const createTask = async (req, res) => {
    try {
        const { tenantId, user } = req;
        const {
            title,
            description,
            status = 'TODO',
            priority = 'MEDIUM',
            dueDate,
            assignedToId,
            leadId,
            opportunityId,
            tags = [],
        } = req.body;

        if (!title || !title.trim()) {
            return res.status(400).json({ success: false, message: 'Title is required' });
        }

        const task = await prisma.task.create({
            data: {
                tenantId,
                title: title.trim(),
                description: description?.trim() || null,
                status,
                priority,
                dueDate: dueDate ? new Date(dueDate) : null,
                assignedToId: assignedToId || null,
                leadId: leadId || null,
                opportunityId: opportunityId || null,
                tags: Array.isArray(tags) ? tags.filter(Boolean) : [],
                createdById: user.id,
            },
            include: {
                assignedTo: { select: { id: true, firstName: true, lastName: true, email: true, avatar: true } },
                createdBy: { select: { id: true, firstName: true, lastName: true } },
                activities: {
                    include: {
                        user: {
                            select: { firstName: true, lastName: true }
                        }
                    },
                    orderBy: { createdAt: 'desc' }
                }
            }
        });

        // Log activity
        const assignedName = assignedToId && task.assignedTo
            ? `${task.assignedTo.firstName} ${task.assignedTo.lastName}`
            : 'Unassigned';
        const creatorName = `${user.firstName} ${user.lastName}`;

        await logTaskActivity({
            tenantId,
            userId: user.id,
            title: 'Task created',
            description: `Task "${title}" created and assigned to ${assignedName} by ${creatorName}`,
            taskId: task.id,
            type: 'NOTE'
        });

        // Send notification
        if (assignedToId) {
            await NotificationService.notifyTaskAssigned(task.id, tenantId, assignedToId, creatorName, title);
        }

        return res.status(201).json({ success: true, data: { task } });
    } catch (error) {
        console.error('Create task error:', error);
        return res.status(500).json({ success: false, message: 'Failed to create task', error: error.message });
    }
};

// Update
const updateTask = async (req, res) => {
    try {
        const { id } = req.params;
        const { tenantId } = req;
        const data = req.body;

        const existing = await prisma.task.findFirst({ where: { id, tenantId } });
        if (!existing) {
            return res.status(404).json({ success: false, message: 'Task not found' });
        }

        const updated = await prisma.task.update({
            where: { id },
            data: {
                title: data.title?.trim() ?? existing.title,
                description: data.description?.trim() ?? existing.description,
                status: data.status || existing.status,
                priority: data.priority || existing.priority,
                dueDate: data.dueDate ? new Date(data.dueDate) : data.dueDate === null ? null : existing.dueDate,
                assignedToId: data.assignedToId !== undefined ? data.assignedToId || null : existing.assignedToId,
                leadId: data.leadId !== undefined ? data.leadId || null : existing.leadId,
                opportunityId: data.opportunityId !== undefined ? data.opportunityId || null : existing.opportunityId,
                tags: Array.isArray(data.tags) ? data.tags.filter(Boolean) : existing.tags,
            },
            include: {
                assignedTo: { select: { id: true, firstName: true, lastName: true, email: true, avatar: true } },
                createdBy: { select: { id: true, firstName: true, lastName: true } },
                activities: {
                    include: {
                        user: {
                            select: { firstName: true, lastName: true }
                        }
                    },
                    orderBy: { createdAt: 'desc' }
                }
            }
        });

        // Log activity for changes
        const changes = [];

        if (data.title && data.title !== existing.title) {
            changes.push(`Title: "${existing.title}" → "${data.title}"`);
        }

        if (data.status && data.status !== existing.status) {
            changes.push(`Status: ${existing.status} → ${data.status}`);
        }

        if (data.priority && data.priority !== existing.priority) {
            changes.push(`Priority: ${existing.priority} → ${data.priority}`);
        }

        if (data.dueDate !== undefined) {
            const oldDate = existing.dueDate ? new Date(existing.dueDate).toLocaleDateString() : '-';
            const newDate = data.dueDate ? new Date(data.dueDate).toLocaleDateString() : '-';
            if (oldDate !== newDate) {
                changes.push(`Due Date: ${oldDate} → ${newDate}`);
            }
        }

        if (data.assignedToId !== undefined && data.assignedToId !== existing.assignedToId) {
            const changerName = `${req.user.firstName} ${req.user.lastName}`;
            const newAssignee = data.assignedToId
                ? updated.assignedTo
                    ? `${updated.assignedTo.firstName} ${updated.assignedTo.lastName}`
                    : 'Unknown'
                : 'Unassigned';
            changes.push(`Assigned to ${newAssignee} by ${changerName}`);
        }

        if (Array.isArray(data.tags) && JSON.stringify(data.tags) !== JSON.stringify(existing.tags)) {
            const prev = Array.isArray(existing.tags) ? existing.tags.join(', ') : '-';
            const next = Array.isArray(data.tags) ? data.tags.join(', ') : '-';
            if (prev !== next) changes.push(`Tags: ${prev} → ${next}`);
        }

        if (changes.length > 0) {
            const changerName = `${req.user.firstName} ${req.user.lastName}`;
            const changeList = changes.slice(0, 10).join('\n');
            await logTaskActivity({
                tenantId,
                userId: req.user.id,
                title: 'Task updated',
                description: changeList,
                taskId: id,
                type: 'NOTE'
            });

            // Send notification for assignment changes
            if (data.assignedToId !== undefined && data.assignedToId !== existing.assignedToId) {
                await NotificationService.notifyTaskAssigned(id, tenantId, data.assignedToId, changerName, updated.title);
            }
        }

        return res.json({ success: true, data: { task: updated } });
    } catch (error) {
        console.error('Update task error:', error);
        return res.status(500).json({ success: false, message: 'Failed to update task', error: error.message });
    }
};

// Delete
const deleteTask = async (req, res) => {
    try {
        const { id } = req.params;
        const { tenantId } = req;

        const existing = await prisma.task.findFirst({ where: { id, tenantId } });
        if (!existing) {
            return res.status(404).json({ success: false, message: 'Task not found' });
        }

        await prisma.task.delete({ where: { id } });
        return res.json({ success: true, message: 'Task deleted' });
    } catch (error) {
        console.error('Delete task error:', error);
        return res.status(500).json({ success: false, message: 'Failed to delete task', error: error.message });
    }
};

// Status stats for Kanban counters
const getTaskStats = async (req, res) => {
    try {
        const { tenantId } = req;
        const statuses = ['TODO', 'IN_PROGRESS', 'REVIEW', 'BLOCKED', 'DONE'];

        const counts = await prisma.task.groupBy({
            by: ['status'],
            where: { tenantId },
            _count: { status: true },
        });

        const stats = statuses.reduce((acc, status) => {
            const match = counts.find(c => c.status === status);
            acc[status] = match?._count?.status || 0;
            return acc;
        }, {});

        const total = counts.reduce((sum, c) => sum + (c._count?.status || 0), 0);

        return res.json({ success: true, data: { stats: { ...stats, total } } });
    } catch (error) {
        console.error('Task stats error:', error);
        return res.status(500).json({ success: false, message: 'Failed to fetch task stats', error: error.message });
    }
};

module.exports = {
    getTasks,
    getTask,
    createTask,
    updateTask,
    deleteTask,
    getTaskStats,
};
