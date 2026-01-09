'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import api from '@/lib/api';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Edit, Trash2, DollarSign, Calendar, User, Building, Mail, Phone, TrendingUp } from 'lucide-react';

const stageColors = {
    QUALIFICATION: 'bg-gray-500',
    NEEDS_ANALYSIS: 'bg-blue-500',
    PROPOSAL: 'bg-purple-500',
    NEGOTIATION: 'bg-orange-500',
    CLOSED_WON: 'bg-green-500',
    CLOSED_LOST: 'bg-red-500'
};

const priorityColors = {
    URGENT: 'bg-red-500',
    HIGH: 'bg-orange-500',
    MEDIUM: 'bg-yellow-500',
    LOW: 'bg-green-500'
};

const OpportunityDetailPage = () => {
    const router = useRouter();
    const params = useParams();
    const opportunityId = params?.id;
    const [opportunity, setOpportunity] = useState(null);
    const [loading, setLoading] = useState(true);
    const { handleError } = useApiErrorHandler();

    useEffect(() => {
        if (opportunityId) {
            fetchOpportunity();
        }
    }, [opportunityId]);

    const fetchOpportunity = async () => {
        try {
            setLoading(true);
            const response = await api.get(`/opportunities/${params.id}`);
            const payload = response.data || response;
            const opp = payload.opportunity || payload?.data?.opportunity || payload?.data;
            setOpportunity(opp);
        } catch (error) {
            handleError(error, 'Failed to fetch opportunity');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!confirm('Are you sure you want to delete this opportunity?')) return;

        try {
            await api.delete(`/opportunities/${params.id}`);
            router.push('/opportunities');
        } catch (error) {
            handleError(error, 'Failed to delete opportunity');
        }
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR'
        }).format(amount || 0);
    };

    const formatDate = (date) => {
        if (!date) return 'Not set';
        return new Date(date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const formatStage = (stage) => {
        return stage.split('_').map(word => word.charAt(0) + word.slice(1).toLowerCase()).join(' ');
    };

    if (loading) {
        return (
            <div className="p-6">
                <div className="text-center py-12">Loading opportunity...</div>
            </div>
        );
    }

    if (!opportunity) {
        return (
            <div className="p-6">
                <div className="text-center py-12">Opportunity not found</div>
            </div>
        );
    }

    return (
        <div className="p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={() => router.back()}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold">{opportunity.name}</h1>
                        {opportunity.company && (
                            <p className="text-muted-foreground">{opportunity.company}</p>
                        )}
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => router.push(`/opportunities/${params.id}/edit`)}>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit
                    </Button>
                    <Button variant="destructive" onClick={handleDelete}>
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Content */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Overview */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Overview</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div>
                                    <div className="text-sm text-muted-foreground mb-1">Amount</div>
                                    <div className="text-2xl font-bold">{formatCurrency(opportunity.amount)}</div>
                                </div>

                                <div>
                                    <div className="text-sm text-muted-foreground mb-1">Probability</div>
                                    <div className="text-2xl font-bold">{opportunity.probability}%</div>
                                </div>

                                <div>
                                    <div className="text-sm text-muted-foreground mb-1">Weighted Value</div>
                                    <div className="text-2xl font-bold">
                                        {formatCurrency((opportunity.amount * opportunity.probability) / 100)}
                                    </div>
                                </div>

                                <div>
                                    <div className="text-sm text-muted-foreground mb-1">Stage</div>
                                    <Badge className={stageColors[opportunity.stage]}>
                                        {formatStage(opportunity.stage)}
                                    </Badge>
                                </div>
                            </div>

                            {opportunity.description && (
                                <div>
                                    <div className="text-sm text-muted-foreground mb-1">Description</div>
                                    <p className="text-sm">{typeof opportunity.description === 'object' ? opportunity.description?.text : opportunity.description}</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Contact Information */}
                    {(opportunity.contactName || opportunity.contactEmail || opportunity.contactPhone) && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Contact Information</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {opportunity.contactName && (
                                    <div className="flex items-center gap-3">
                                        <User className="h-4 w-4 text-muted-foreground" />
                                        <div>
                                            <div className="text-sm font-medium">{opportunity.contactName}</div>
                                            <div className="text-xs text-muted-foreground">Contact Name</div>
                                        </div>
                                    </div>
                                )}

                                {opportunity.contactEmail && (
                                    <div className="flex items-center gap-3">
                                        <Mail className="h-4 w-4 text-muted-foreground" />
                                        <div>
                                            <div className="text-sm font-medium">{opportunity.contactEmail}</div>
                                            <div className="text-xs text-muted-foreground">Email</div>
                                        </div>
                                    </div>
                                )}

                                {opportunity.contactPhone && (
                                    <div className="flex items-center gap-3">
                                        <Phone className="h-4 w-4 text-muted-foreground" />
                                        <div>
                                            <div className="text-sm font-medium">{opportunity.contactPhone}</div>
                                            <div className="text-xs text-muted-foreground">Phone</div>
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    )}

                    {/* Notes */}
                    {opportunity.notes && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Notes</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm whitespace-pre-wrap">{typeof opportunity.notes === 'object' ? opportunity.notes?.text : opportunity.notes}</p>
                            </CardContent>
                        </Card>
                    )}

                    {/* Activity Timeline */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Activity Timeline</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {opportunity.activities && opportunity.activities.length > 0 ? (
                                <div className="space-y-4">
                                    {opportunity.activities.map((activity) => (
                                        <div
                                            key={activity.id}
                                            className="flex gap-4 border-l-2 border-gray-200 pl-4 pb-4"
                                        >
                                            <div className="flex-1 space-y-1">
                                                <div className="flex items-center gap-2 text-xs text-gray-500">
                                                    <span className="uppercase tracking-wide font-semibold text-gray-600">{activity.type}</span>
                                                    {activity.user && (
                                                        <span>· {activity.user.firstName} {activity.user.lastName}</span>
                                                    )}
                                                    <span>· {new Date(activity.createdAt).toLocaleString()}</span>
                                                </div>
                                                <p className="text-sm text-gray-700 font-medium">{activity.title}</p>
                                                {activity.description && (
                                                    <p className="text-sm text-gray-600">{activity.description}</p>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-gray-500 text-center py-4">No activities yet</p>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Sidebar */}
                <div className="space-y-6">
                    {/* Details */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <div className="text-sm text-muted-foreground mb-1">Priority</div>
                                <Badge className={priorityColors[opportunity.priority]}>
                                    {opportunity.priority}
                                </Badge>
                            </div>

                            <div>
                                <div className="text-sm text-muted-foreground mb-1">Source</div>
                                <div className="text-sm font-medium">
                                    {opportunity.source.replace(/_/g, ' ')}
                                </div>
                            </div>

                            <div>
                                <div className="text-sm text-muted-foreground mb-1">Type</div>
                                <div className="text-sm font-medium">
                                    {opportunity.type.replace(/_/g, ' ')}
                                </div>
                            </div>

                            {opportunity.assignedTo && (
                                <div>
                                    <div className="text-sm text-muted-foreground mb-1">Assigned To</div>
                                    <div className="text-sm font-medium">
                                        {opportunity.assignedTo.firstName} {opportunity.assignedTo.lastName}
                                    </div>
                                    <div className="text-xs text-muted-foreground">{opportunity.assignedTo.email}</div>
                                </div>
                            )}

                            <div>
                                <div className="text-sm text-muted-foreground mb-1">Expected Close Date</div>
                                <div className="text-sm font-medium">{formatDate(opportunity.expectedCloseDate)}</div>
                            </div>

                            {opportunity.actualCloseDate && (
                                <div>
                                    <div className="text-sm text-muted-foreground mb-1">Actual Close Date</div>
                                    <div className="text-sm font-medium">{formatDate(opportunity.actualCloseDate)}</div>
                                </div>
                            )}

                            {opportunity.tags && opportunity.tags.length > 0 && (
                                <div>
                                    <div className="text-sm text-muted-foreground mb-2">Tags</div>
                                    <div className="flex flex-wrap gap-1">
                                        {opportunity.tags.map((tag, idx) => (
                                            <Badge key={idx} variant="outline" className="text-xs">
                                                {tag}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Metadata */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Metadata</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 text-sm">
                            <div>
                                <div className="text-muted-foreground">Created</div>
                                <div>{formatDate(opportunity.createdAt)}</div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Last Updated</div>
                                <div>{formatDate(opportunity.updatedAt)}</div>
                            </div>
                            {opportunity.createdBy && (
                                <div>
                                    <div className="text-muted-foreground">Created By</div>
                                    <div>
                                        {opportunity.createdBy.firstName} {opportunity.createdBy.lastName}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default OpportunityDetailPage;
