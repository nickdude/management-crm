const prisma = require('../config/database');
const NotificationService = require('../services/notification.service');
const { checkLeadLimit } = require('../utils/subscriptionLimits');

const mapLeadPriorityToOpportunity = (priority) => {
    switch (priority) {
        case 'HOT':
            return 'URGENT';
        case 'HIGH':
            return 'HIGH';
        case 'WARM':
        case 'MEDIUM':
            return 'MEDIUM';
        case 'LOW':
        case 'COLD':
            return 'LOW';
        default:
            return 'MEDIUM';
    }
};

// Get all leads for a tenant
const getLeads = async (req, res) => {
    try {
        const { tenantId } = req;
        const {
            page = 1,
            limit = 10,
            search,
            status,
            source,
            priority,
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
                    { firstName: { contains: search, mode: 'insensitive' } },
                    { lastName: { contains: search, mode: 'insensitive' } },
                    { email: { contains: search, mode: 'insensitive' } },
                    { phone: { contains: search, mode: 'insensitive' } },
                    { company: { contains: search, mode: 'insensitive' } }
                ]
            }),
            ...(status && { status }),
            ...(source && { source }),
            ...(priority && { priority }),
            ...(tagsArray && tagsArray.length > 0 && { tags: { hasSome: tagsArray } }),
            ...(assignedToId && { assignedToId })
        };

        const [leads, total] = await Promise.all([
            prisma.lead.findMany({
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
            prisma.lead.count({ where })
        ]);

        res.json({
            success: true,
            data: {
                leads,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / parseInt(limit))
                }
            }
        });
    } catch (error) {
        console.error('Get leads error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch leads',
            error: error.message
        });
    }
};

// Get single lead
const getLead = async (req, res) => {
    try {
        const { id } = req.params;
        const { tenantId, user } = req;

        const lead = await prisma.lead.findFirst({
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

        if (!lead) {
            return res.status(404).json({
                success: false,
                message: 'Lead not found'
            });
        }

        res.json({
            success: true,
            data: { lead }
        });
    } catch (error) {
        console.error('Get lead error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch lead',
            error: error.message
        });
    }
};

// Create lead
const createLead = async (req, res) => {
    try {
        const { tenantId, user } = req;
        const {
            firstName,
            lastName,
            email,
            phone,
            company,
            designation,
            source,
            status,
            priority,
            assignedToId,
            tags,
            notes
        } = req.body;

        // Check lead limit for non-super-admin users
        if (user.role !== 'SUPER_ADMIN') {
            const limitCheck = await checkLeadLimit(tenantId);
            if (!limitCheck.allowed) {
                return res.status(403).json({
                    success: false,
                    message: limitCheck.message,
                    code: 'LEAD_LIMIT_REACHED',
                    usage: {
                        current: limitCheck.currentCount,
                        limit: limitCheck.limit,
                    },
                });
            }
        }

        // Check for duplicate
        if (email || phone) {
            const existing = await prisma.lead.findFirst({
                where: {
                    tenantId,
                    OR: [
                        ...(email ? [{ email }] : []),
                        ...(phone ? [{ phone }] : [])
                    ]
                }
            });

            if (existing) {
                return res.status(400).json({
                    success: false,
                    message: 'Lead with this email or phone already exists'
                });
            }
        }

        const lead = await prisma.lead.create({
            data: {
                tenantId,
                firstName,
                lastName,
                email,
                phone,
                company,
                designation,
                source,
                status: status || 'NEW',
                priority: priority || 'MEDIUM',
                assignedToId: assignedToId || null,
                createdById: user.id,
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

        // Log creation activity
        const assignedName = lead.assignedTo
            ? `${lead.assignedTo.firstName} ${lead.assignedTo.lastName}`
            : 'Unassigned';
        await prisma.activity.create({
            data: {
                tenantId,
                type: 'NOTE',
                title: 'Lead created',
                description: `Lead "${firstName} ${lastName}" created and assigned to ${assignedName}`,
                leadId: lead.id,
                userId: user.id
            }
        });

        // Send notification
        if (assignedToId) {
            const creatorName = `${user.firstName} ${user.lastName}`;
            const leadName = `${firstName} ${lastName}`;
            await NotificationService.notifyLeadAssigned(lead.id, tenantId, assignedToId, creatorName, leadName);
        }

        res.status(201).json({
            success: true,
            message: 'Lead created successfully',
            data: { lead }
        });
    } catch (error) {
        console.error('Create lead error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create lead',
            error: error.message
        });
    }
};

// Update lead
const updateLead = async (req, res) => {
    try {
        const { id } = req.params;
        const { tenantId, user } = req;
        const {
            firstName,
            lastName,
            email,
            phone,
            company,
            designation,
            status,
            priority,
            assignedToId,
            tags,
            notes,
            stage,
            lostReason
        } = req.body;

        // Check if lead exists
        const existing = await prisma.lead.findFirst({
            where: { id, tenantId }
        });

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'Lead not found'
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

        await addChange('firstName', existing.firstName, firstName ?? existing.firstName);
        await addChange('lastName', existing.lastName, lastName ?? existing.lastName);
        await addChange('email', existing.email, email ?? existing.email);
        await addChange('phone', existing.phone, phone ?? existing.phone);
        await addChange('company', existing.company, company ?? existing.company);
        await addChange('designation', existing.designation, designation ?? existing.designation);
        await addChange('status', existing.status, status ?? existing.status);
        await addChange('priority', existing.priority, priority ?? existing.priority);
        await addChange('assignedToId', existing.assignedToId, assignedToId ?? existing.assignedToId);
        await addChange('stage', existing.stage, stage ?? existing.stage);
        await addChange('lostReason', existing.lostReason, lostReason ?? existing.lostReason);
        if (tags) {
            const prev = Array.isArray(existing.tags) ? existing.tags.join(', ') : '-';
            const next = Array.isArray(tags) ? tags.join(', ') : '-';
            if (prev !== next) changes.push(`tags: ${prev} → ${next}`);
        }

        const lead = await prisma.lead.update({
            where: { id },
            data: {
                ...(firstName && { firstName }),
                ...(lastName && { lastName }),
                ...(email !== undefined && { email }),
                ...(phone !== undefined && { phone }),
                ...(company !== undefined && { company }),
                ...(designation !== undefined && { designation }),
                ...(status && { status }),
                ...(priority && { priority }),
                ...(assignedToId !== undefined && { assignedToId }),
                ...(tags && { tags }),
                ...(notes !== undefined && { notes }),
                ...(stage && { stage }),
                ...(lostReason !== undefined && { lostReason }),
                ...(status === 'WON' && { convertedAt: new Date() })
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
            const changeList = changes.slice(0, 6).join('\n');
            await prisma.activity.create({
                data: {
                    tenantId,
                    type: 'NOTE',
                    title: 'Lead updated',
                    description: changeList,
                    leadId: id,
                    userId: user.id
                }
            });

            // Send notification for assignment changes
            if (assignedToId !== undefined && assignedToId !== existing.assignedToId) {
                const leadName = `${lead.firstName} ${lead.lastName}`;
                const changerName = `${user.firstName} ${user.lastName}`;
                console.log(`[LEAD UPDATE] Lead reassigned - old: ${existing.assignedToId}, new: ${assignedToId}`);
                await NotificationService.notifyLeadAssigned(id, tenantId, assignedToId, changerName, leadName);
            }

            // Send notification for status changes
            if (status && status !== existing.status) {
                const leadName = `${lead.firstName} ${lead.lastName}`;
                await NotificationService.notifyLeadStatusChanged(id, tenantId, leadName, status);
            }
        }

        res.json({
            success: true,
            message: 'Lead updated successfully',
            data: { lead }
        });
    } catch (error) {
        console.error('Update lead error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update lead',
            error: error.message
        });
    }
};

// Delete lead
const deleteLead = async (req, res) => {
    try {
        const { id } = req.params;
        const { tenantId } = req;

        const existing = await prisma.lead.findFirst({
            where: { id, tenantId }
        });

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'Lead not found'
            });
        }

        await prisma.lead.delete({
            where: { id }
        });

        res.json({
            success: true,
            message: 'Lead deleted successfully'
        });
    } catch (error) {
        console.error('Delete lead error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete lead',
            error: error.message
        });
    }
};

// Get lead stats
const getLeadStats = async (req, res) => {
    try {
        const { tenantId } = req;

        const [total, newLeads, qualified, won, lost] = await Promise.all([
            prisma.lead.count({ where: { tenantId } }),
            prisma.lead.count({ where: { tenantId, status: 'NEW' } }),
            prisma.lead.count({ where: { tenantId, status: 'QUALIFIED' } }),
            prisma.lead.count({ where: { tenantId, status: 'WON' } }),
            prisma.lead.count({ where: { tenantId, status: 'LOST' } })
        ]);

        const sourceStats = await prisma.lead.groupBy({
            by: ['source'],
            where: { tenantId },
            _count: true
        });

        res.json({
            success: true,
            data: {
                stats: {
                    total,
                    new: newLeads,
                    qualified,
                    won,
                    lost,
                    conversionRate: total > 0 ? ((won / total) * 100).toFixed(2) : 0
                },
                sourceStats
            }
        });
    } catch (error) {
        console.error('Get lead stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch lead stats',
            error: error.message
        });
    }
};

const convertLeadToOpportunity = async (req, res) => {
    try {
        const { id } = req.params;
        const { tenantId, user } = req;

        const lead = await prisma.lead.findFirst({
            where: { id, tenantId }
        });

        if (!lead) {
            return res.status(404).json({
                success: false,
                message: 'Lead not found'
            });
        }

        if (lead.convertedAt) {
            return res.status(400).json({
                success: false,
                message: 'Lead is already converted'
            });
        }

        const nameParts = [lead.firstName, lead.lastName].filter(Boolean).join(' ').trim();
        const opportunityName = nameParts || lead.company || 'New Opportunity';
        const contactName = nameParts || null;
        const mappedPriority = mapLeadPriorityToOpportunity(lead.priority);

        const [opportunity, updatedLead] = await prisma.$transaction([
            prisma.opportunity.create({
                data: {
                    tenantId,
                    name: opportunityName,
                    contactName,
                    contactEmail: lead.email || null,
                    contactPhone: lead.phone || null,
                    company: lead.company || null,
                    stage: 'QUALIFICATION',
                    probability: 10,
                    source: 'LEAD_CONVERSION',
                    type: 'NEW_BUSINESS',
                    priority: mappedPriority,
                    assignedToId: lead.assignedToId || null,
                    createdById: user.id,
                    leadId: lead.id,
                    tags: lead.tags || [],
                    amount: 0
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
            }),
            prisma.lead.update({
                where: { id },
                data: {
                    status: 'WON',
                    convertedAt: new Date()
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
            })
        ]);

        await prisma.activity.create({
            data: {
                tenantId,
                type: 'NOTE',
                title: 'Lead converted to opportunity',
                description: `Converted to opportunity: ${opportunity.name}`,
                leadId: lead.id,
                userId: user.id
            }
        });

        res.status(201).json({
            success: true,
            message: 'Lead converted to opportunity',
            data: { opportunity, lead: updatedLead }
        });
    } catch (error) {
        console.error('Convert lead error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to convert lead',
            error: error.message
        });
    }
};

const undoLeadConversion = async (req, res) => {
    try {
        const { id } = req.params;
        const { tenantId, user } = req;

        const lead = await prisma.lead.findFirst({ where: { id, tenantId } });
        if (!lead) {
            return res.status(404).json({
                success: false,
                message: 'Lead not found'
            });
        }

        if (!lead.convertedAt) {
            return res.status(400).json({
                success: false,
                message: 'Lead is not converted'
            });
        }

        const opportunity = await prisma.opportunity.findFirst({
            where: { leadId: id, tenantId }
        });

        await prisma.$transaction([
            prisma.opportunity.deleteMany({ where: { leadId: id, tenantId } }),
            prisma.lead.update({
                where: { id },
                data: {
                    status: 'CONTACTED',
                    convertedAt: null
                }
            })
        ]);

        await prisma.activity.create({
            data: {
                tenantId,
                type: 'NOTE',
                title: 'Lead conversion undone',
                description: 'Conversion to opportunity was reverted',
                leadId: id,
                userId: user.id
            }
        });

        res.json({
            success: true,
            message: 'Lead conversion reverted',
            data: {
                lead: { ...lead, status: 'CONTACTED', convertedAt: null },
                removedOpportunityId: opportunity?.id || null
            }
        });
    } catch (error) {
        console.error('Undo convert lead error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to undo conversion',
            error: error.message
        });
    }
};

const importLeads = async (req, res) => {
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
            // Parse CSV/Excel file
            const Papa = require('papaparse');
            const XLSX = require('xlsx');

            let data = file.buffer.toString('utf-8');

            // Try parsing as CSV first
            const parseResult = Papa.parse(data, {
                header: true,
                skipEmptyLines: true,
                dynamicTyping: false
            });

            if (parseResult.errors && parseResult.errors.length > 0) {
                // Try parsing as Excel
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

        // Check lead limit for non-super-admin users
        if (user.role !== 'SUPER_ADMIN') {
            const limitCheck = await checkLeadLimit(tenantId);
            const availableSlots = limitCheck.limit - limitCheck.currentCount;

            if (rows.length > availableSlots) {
                return res.status(403).json({
                    success: false,
                    message: `Cannot import ${rows.length} leads. You can only add ${availableSlots} more lead(s) based on your current plan (${limitCheck.currentCount}/${limitCheck.limit} used).`,
                    code: 'LEAD_LIMIT_EXCEEDED',
                    usage: {
                        current: limitCheck.currentCount,
                        limit: limitCheck.limit,
                        available: availableSlots,
                        requested: rows.length,
                    },
                });
            }
        }

        let importedCount = 0;
        let failedCount = 0;

        // Process each row
        for (let idx = 0; idx < rows.length; idx++) {
            try {
                const row = rows[idx];
                const rowNumber = idx + 2; // +2 because of header row and 0-based index

                // Validate required fields
                if (!row.firstName || !row.firstName.toString().trim()) {
                    errors.push({
                        row: rowNumber,
                        message: 'firstName is required'
                    });
                    failedCount++;
                    continue;
                }

                if (!row.lastName || !row.lastName.toString().trim()) {
                    errors.push({
                        row: rowNumber,
                        message: 'lastName is required'
                    });
                    failedCount++;
                    continue;
                }

                // Check for duplicates (email or phone)
                if (row.email || row.phone) {
                    const existing = await prisma.lead.findFirst({
                        where: {
                            tenantId,
                            OR: [
                                ...(row.email ? [{ email: row.email.toString().trim() }] : []),
                                ...(row.phone ? [{ phone: row.phone.toString().trim() }] : [])
                            ]
                        }
                    });

                    if (existing) {
                        errors.push({
                            row: rowNumber,
                            message: `Lead with email "${row.email}" or phone "${row.phone}" already exists`
                        });
                        failedCount++;
                        continue;
                    }
                }

                // Create lead
                const lead = await prisma.lead.create({
                    data: {
                        tenantId,
                        firstName: row.firstName.toString().trim(),
                        lastName: row.lastName.toString().trim(),
                        email: row.email ? row.email.toString().trim() : null,
                        phone: row.phone ? row.phone.toString().trim() : null,
                        company: row.company ? row.company.toString().trim() : null,
                        designation: row.designation ? row.designation.toString().trim() : null,
                        source: row.source ? row.source.toString().trim().toUpperCase() : 'MANUAL',
                        status: row.status ? row.status.toString().trim().toUpperCase() : 'NEW',
                        priority: row.priority ? row.priority.toString().trim().toUpperCase() : 'MEDIUM',
                        tags: row.tags
                            ? row.tags
                                .toString()
                                .split(',')
                                .map(t => t.trim())
                                .filter(Boolean)
                            : [],
                        notes: row.notes ? row.notes.toString().trim() : null,
                        createdById: user.id
                    }
                });

                // Log activity
                await prisma.activity.create({
                    data: {
                        tenantId,
                        type: 'NOTE',
                        title: 'Lead imported',
                        description: `Lead "${row.firstName} ${row.lastName}" imported via bulk import`,
                        leadId: lead.id,
                        userId: user.id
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
            message: `Import completed. ${importedCount} leads imported, ${failedCount} failed`,
            data: {
                totalProcessed: rows.length,
                importedCount,
                failedCount,
                errors: errors.slice(0, 100) // Return first 100 errors
            }
        });
    } catch (error) {
        console.error('Import leads error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to import leads',
            error: error.message
        });
    }
};

module.exports = {
    getLeads,
    getLead,
    createLead,
    updateLead,
    deleteLead,
    getLeadStats,
    convertLeadToOpportunity,
    undoLeadConversion,
    importLeads
};