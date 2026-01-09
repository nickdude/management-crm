const prisma = require('../config/database');
const NotificationService = require('../services/notification.service');

const logOpportunityActivity = async ({ tenantId, userId, title, description, opportunityId }) => {
    try {
        await prisma.activity.create({
            data: {
                tenantId,
                type: 'NOTE',
                title,
                description,
                opportunityId,
                userId
            }
        });
    } catch (err) {
        console.error('Opportunity activity log failed:', err.message);
    }
};

// Get all opportunities for a tenant
const getOpportunities = async (req, res) => {
    try {
        const { tenantId, user } = req;
        const {
            page = 1,
            limit = 10,
            search,
            stage,
            source,
            priority,
            type,
            tags,
            assignedToId
        } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        // Normalize tags filter (comma-separated -> array)
        const tagsArray = Array.isArray(tags)
            ? tags
            : (typeof tags === 'string' && tags
                ? tags.split(',').map(t => t.trim()).filter(Boolean)
                : null);

        const where = {
            tenantId,
            ...(search && {
                OR: [
                    { name: { contains: search, mode: 'insensitive' } },
                    { contactName: { contains: search, mode: 'insensitive' } },
                    { contactEmail: { contains: search, mode: 'insensitive' } },
                    { contactPhone: { contains: search, mode: 'insensitive' } },
                    { company: { contains: search, mode: 'insensitive' } }
                ]
            }),
            ...(stage && { stage }),
            ...(source && { source }),
            ...(priority && { priority }),
            ...(type && { type }),
            ...(tagsArray && tagsArray.length > 0 && { tags: { hasSome: tagsArray } }),
            ...(assignedToId && { assignedToId })
        };

        const [opportunities, total] = await Promise.all([
            prisma.opportunity.findMany({
                where,
                skip,
                take: parseInt(limit),
                include: {
                    assignedTo: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            email: true
                        }
                    },
                    createdBy: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true
                        }
                    }
                },
                orderBy: { createdAt: 'desc' }
            }),
            prisma.opportunity.count({ where })
        ]);

        res.json({
            success: true,
            data: {
                opportunities,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / parseInt(limit))
                }
            }
        });
    } catch (error) {
        console.error('Get opportunities error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch opportunities',
            error: error.message
        });
    }
};

// Get single opportunity
const getOpportunity = async (req, res) => {
    try {
        const { id } = req.params;
        const { tenantId, user } = req;

        const opportunity = await prisma.opportunity.findFirst({
            where: { id, tenantId },
            include: {
                assignedTo: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                        avatar: true
                    }
                },
                createdBy: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true
                    }
                },
                activities: {
                    include: {
                        user: {
                            select: {
                                firstName: true,
                                lastName: true
                            }
                        }
                    },
                    orderBy: { createdAt: 'desc' }
                }
            }
        });

        if (!opportunity) {
            return res.status(404).json({
                success: false,
                message: 'Opportunity not found'
            });
        }

        res.json({
            success: true,
            data: { opportunity }
        });
    } catch (error) {
        console.error('Get opportunity error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch opportunity',
            error: error.message
        });
    }
};

// Create opportunity
const createOpportunity = async (req, res) => {
    try {
        const { tenantId, user } = req;
        const {
            name,
            description,
            amount,
            stage,
            probability,
            source,
            type,
            priority,
            contactName,
            contactEmail,
            contactPhone,
            company,
            assignedToId,
            leadId,
            expectedCloseDate,
            tags,
            notes
        } = req.body;

        const opportunity = await prisma.opportunity.create({
            data: {
                tenantId,
                name,
                description,
                amount: parseFloat(amount) || 0,
                stage: stage || 'QUALIFICATION',
                probability: parseInt(probability) || 0,
                source: source || 'OTHER',
                type: type || 'NEW_BUSINESS',
                priority: priority || 'MEDIUM',
                contactName,
                contactEmail,
                contactPhone,
                company,
                assignedToId: assignedToId || null,
                createdById: user.id,
                leadId: leadId || null,
                expectedCloseDate: expectedCloseDate ? new Date(expectedCloseDate) : null,
                tags: tags || [],
                notes
            },
            include: {
                assignedTo: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true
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

        const assignedName = opportunity.assignedTo
            ? `${opportunity.assignedTo.firstName} ${opportunity.assignedTo.lastName}`
            : 'Unassigned';

        await logOpportunityActivity({
            tenantId,
            userId: user.id,
            title: 'Opportunity created',
            description: `Created opportunity "${opportunity.name}" and assigned to ${assignedName}`,
            opportunityId: opportunity.id
        });

        // Send notification
        if (assignedToId) {
            const creatorName = `${user.firstName} ${user.lastName}`;
            await NotificationService.notifyOpportunityAssigned(
                opportunity.id,
                tenantId,
                assignedToId,
                creatorName,
                name,
                amount
            );
        }

        res.status(201).json({
            success: true,
            message: 'Opportunity created successfully',
            data: { opportunity }
        });
    } catch (error) {
        console.error('Create opportunity error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create opportunity',
            error: error.message
        });
    }
};

// Update opportunity
const updateOpportunity = async (req, res) => {
    try {
        const { id } = req.params;
        const { tenantId, user } = req;
        const {
            name,
            description,
            amount,
            stage,
            probability,
            source,
            type,
            priority,
            contactName,
            contactEmail,
            contactPhone,
            company,
            assignedToId,
            expectedCloseDate,
            lostReason,
            competitorName,
            tags,
            notes
        } = req.body;

        // Check if opportunity exists
        const existing = await prisma.opportunity.findFirst({
            where: { id, tenantId }
        });

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'Opportunity not found'
            });
        }

        const changes = [];
        const addChange = async (field, from, to) => {
            if (from !== to) {
                // For assignedToId, show who assigned to whom
                if (field === 'assignedToId') {
                    let toName = 'Unassigned';

                    if (to) {
                        const toUser = await prisma.user.findUnique({ where: { id: to }, select: { firstName: true, lastName: true } });
                        toName = toUser ? `${toUser.firstName} ${toUser.lastName}` : to;
                    }

                    const changerName = `${user.firstName} ${user.lastName}`;
                    changes.push(`Assigned to ${toName} by ${changerName}`);
                } else {
                    changes.push(`${field}: ${from ?? '-'} → ${to ?? '-'}`);
                }
            }
        };

        await addChange('name', existing.name, name ?? existing.name);
        await addChange('description', existing.description, description ?? existing.description);
        await addChange('amount', existing.amount, amount !== undefined ? parseFloat(amount) : existing.amount);
        await addChange('stage', existing.stage, stage ?? existing.stage);
        await addChange('probability', existing.probability, probability !== undefined ? parseInt(probability) : existing.probability);
        await addChange('source', existing.source, source ?? existing.source);
        await addChange('type', existing.type, type ?? existing.type);
        await addChange('priority', existing.priority, priority ?? existing.priority);
        await addChange('contactName', existing.contactName, contactName ?? existing.contactName);
        await addChange('contactEmail', existing.contactEmail, contactEmail ?? existing.contactEmail);
        await addChange('contactPhone', existing.contactPhone, contactPhone ?? existing.contactPhone);
        await addChange('company', existing.company, company ?? existing.company);
        await addChange('assignedToId', existing.assignedToId, assignedToId ?? existing.assignedToId);
        await addChange('expectedCloseDate', existing.expectedCloseDate?.toISOString(), expectedCloseDate ? new Date(expectedCloseDate).toISOString() : existing.expectedCloseDate?.toISOString());
        await addChange('lostReason', existing.lostReason, lostReason ?? existing.lostReason);
        await addChange('competitorName', existing.competitorName, competitorName ?? existing.competitorName);
        if (tags) {
            const prev = Array.isArray(existing.tags) ? existing.tags.join(', ') : '-';
            const next = Array.isArray(tags) ? tags.join(', ') : '-';
            if (prev !== next) changes.push(`tags: ${prev} → ${next}`);
        }

        const opportunity = await prisma.opportunity.update({
            where: { id },
            data: {
                ...(name && { name }),
                ...(description !== undefined && { description }),
                ...(amount !== undefined && { amount: parseFloat(amount) }),
                ...(stage && { stage }),
                ...(probability !== undefined && { probability: parseInt(probability) }),
                ...(source && { source }),
                ...(type && { type }),
                ...(priority && { priority }),
                ...(contactName !== undefined && { contactName }),
                ...(contactEmail !== undefined && { contactEmail }),
                ...(contactPhone !== undefined && { contactPhone }),
                ...(company !== undefined && { company }),
                ...(assignedToId !== undefined && { assignedToId }),
                ...(expectedCloseDate && { expectedCloseDate: new Date(expectedCloseDate) }),
                ...(lostReason !== undefined && { lostReason }),
                ...(competitorName !== undefined && { competitorName }),
                ...(tags && { tags }),
                ...(notes !== undefined && { notes }),
                ...((stage === 'CLOSED_WON' || stage === 'CLOSED_LOST') && { actualCloseDate: new Date() })
            },
            include: {
                assignedTo: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true
                    }
                }
            }
        });
        if (changes.length > 0) {
            const changerName = `${user.firstName} ${user.lastName}`;
            const changeList = changes.slice(0, 6).join('\n');
            await logOpportunityActivity({
                tenantId,
                userId: user.id,
                title: 'Opportunity updated',
                description: changeList,
                opportunityId: id
            });

            // Send notification for assignment changes
            if (assignedToId !== undefined && assignedToId !== existing.assignedToId) {
                await NotificationService.notifyOpportunityAssigned(id, tenantId, assignedToId, changerName, opportunity.name, opportunity.amount);
            }

            // Send notification for stage changes (Won/Lost)
            if (stage && (stage === 'CLOSED_WON' || stage === 'CLOSED_LOST')) {
                await NotificationService.notifyOpportunityStatusChanged(
                    id,
                    tenantId,
                    opportunity.name,
                    stage,
                    opportunity.amount
                );
            }
        }

        res.json({
            success: true,
            message: 'Opportunity updated successfully',
            data: { opportunity }
        });
    } catch (error) {
        console.error('Update opportunity error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update opportunity',
            error: error.message
        });
    }
};

// Delete opportunity
const deleteOpportunity = async (req, res) => {
    try {
        const { id } = req.params;
        const { tenantId, user } = req;

        const existing = await prisma.opportunity.findFirst({
            where: { id, tenantId }
        });

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'Opportunity not found'
            });
        }

        await prisma.$transaction([
            prisma.opportunity.delete({
                where: { id }
            })
        ]);
        await logOpportunityActivity({
            tenantId,
            userId: user.id,
            title: 'Opportunity deleted',
            description: `Deleted opportunity: ${existing.name}`,
            opportunityId: id
        });

        res.json({
            success: true,
            message: 'Opportunity deleted successfully'
        });
    } catch (error) {
        console.error('Delete opportunity error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete opportunity',
            error: error.message
        });
    }
};

// Get opportunity stats
const getOpportunityStats = async (req, res) => {
    try {
        const { tenantId } = req;

        const [total, totalValue, closedWon, closedWonValue, closedLost] = await Promise.all([
            prisma.opportunity.count({ where: { tenantId } }),
            prisma.opportunity.aggregate({
                where: { tenantId },
                _sum: { amount: true }
            }),
            prisma.opportunity.count({ where: { tenantId, stage: 'CLOSED_WON' } }),
            prisma.opportunity.aggregate({
                where: { tenantId, stage: 'CLOSED_WON' },
                _sum: { amount: true }
            }),
            prisma.opportunity.count({ where: { tenantId, stage: 'CLOSED_LOST' } })
        ]);

        const stageStats = await prisma.opportunity.groupBy({
            by: ['stage'],
            where: { tenantId },
            _count: true,
            _sum: { amount: true }
        });

        res.json({
            success: true,
            data: {
                stats: {
                    total,
                    totalValue: totalValue._sum.amount || 0,
                    closedWon,
                    closedWonValue: closedWonValue._sum.amount || 0,
                    closedLost,
                    winRate: total > 0 ? ((closedWon / total) * 100).toFixed(2) : 0
                },
                stageStats
            }
        });
    } catch (error) {
        console.error('Get opportunity stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch opportunity stats',
            error: error.message
        });
    }
};

module.exports = {
    getOpportunities,
    getOpportunity,
    createOpportunity,
    updateOpportunity,
    deleteOpportunity,
    getOpportunityStats
};
