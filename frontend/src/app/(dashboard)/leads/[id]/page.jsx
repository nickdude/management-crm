'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Edit, Trash2, Mail, Phone, MapPin, Building, User, Calendar, ArrowRightCircle } from 'lucide-react';
import { toast } from 'sonner';

const statusColors = {
    NEW: 'bg-blue-100 text-blue-800',
    CONTACTED: 'bg-yellow-100 text-yellow-800',
    QUALIFIED: 'bg-purple-100 text-purple-800',
    NEGOTIATION: 'bg-orange-100 text-orange-800',
    WON: 'bg-green-100 text-green-800',
    LOST: 'bg-red-100 text-red-800',
    UNQUALIFIED: 'bg-gray-100 text-gray-800',
};

const priorityColors = {
    URGENT: 'bg-red-100 text-red-800',
    HIGH: 'bg-orange-100 text-orange-800',
    MEDIUM: 'bg-yellow-100 text-yellow-800',
    LOW: 'bg-green-100 text-green-800',
    VERY_LOW: 'bg-gray-100 text-gray-800',
    NONE: 'bg-gray-50 text-gray-600',
};

export default function LeadDetailPage() {
    const router = useRouter();
    const params = useParams();
    const { handleError } = useApiErrorHandler();
    const leadId = params?.id;

    const [lead, setLead] = useState(null);
    const [loading, setLoading] = useState(true);
    const [converting, setConverting] = useState(false);
    const [undoing, setUndoing] = useState(false);

    useEffect(() => {
        if (leadId) {
            fetchLead();
        }
    }, [leadId]);

    const fetchLead = async () => {
        try {
            setLoading(true);
            const response = await api.get(`/leads/${leadId}`);
            const payload = response.data || response;
            const leadData = payload.lead || payload?.data?.lead || payload?.data;
            setLead(leadData);
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to view this lead.',
                default: 'Failed to fetch lead details'
            });
            router.push('/leads');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!confirm('Are you sure you want to delete this lead?')) return;

        try {
            await api.delete(`/leads/${leadId}`);
            toast.success('Lead deleted successfully');
            router.push('/leads');
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to delete this lead.',
                default: 'Failed to delete lead'
            });
        }
    };

    const handleConvert = async () => {
        if (converting || (lead && lead.convertedAt)) return;
        try {
            setConverting(true);
            const response = await api.post(`/leads/${leadId}/convert`);
            const payload = response.data || response;
            const opportunity = payload.opportunity || payload?.data?.opportunity;
            const updatedLead = payload.lead || payload?.data?.lead;

            if (updatedLead) {
                setLead(updatedLead);
            }

            toast.success('Lead converted to opportunity');
            if (opportunity?.id) {
                router.push(`/opportunities/${opportunity.id}`);
            }
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to convert this lead.',
                default: 'Failed to convert lead'
            });
        } finally {
            setConverting(false);
        }
    };

    const handleUndo = async () => {
        if (undoing || !lead?.convertedAt) return;
        try {
            setUndoing(true);
            const response = await api.post(`/leads/${leadId}/undo-conversion`);
            const payload = response.data || response;
            const updatedLead = payload.lead || payload?.data?.lead;
            if (updatedLead) {
                setLead(updatedLead);
            } else {
                setLead((prev) => prev ? { ...prev, convertedAt: null, status: 'CONTACTED' } : prev);
            }
            toast.success('Conversion undone');
        } catch (error) {
            console.error('Error undoing conversion:', error);
            toast.error(error.message || 'Failed to undo conversion');
        } finally {
            setUndoing(false);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            </div>
        );
    }

    if (!lead) {
        return (
            <div className="text-center py-12">
                <p className="text-gray-500">Lead not found</p>
                <Button className="mt-4" onClick={() => router.push('/leads')}>
                    Back to Leads
                </Button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-start">
                <div>
                    <Button
                        variant="ghost"
                        onClick={() => router.back()}
                        className="mb-4"
                    >
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back
                    </Button>
                    <h1 className="text-3xl font-bold">
                        {lead.firstName} {lead.lastName}
                    </h1>
                    <p className="text-gray-600 mt-1">{lead.company || 'No company'}</p>
                </div>
                <div className="flex gap-2">
                    <div className="flex gap-2">
                        <Button
                            onClick={handleConvert}
                            disabled={!!lead.convertedAt || converting}
                        >
                            <ArrowRightCircle className="h-4 w-4 mr-2" />
                            {lead.convertedAt ? 'Converted' : 'Convert to Opportunity'}
                        </Button>
                        {lead.convertedAt && (
                            <Button
                                variant="outline"
                                onClick={handleUndo}
                                disabled={undoing}
                            >
                                Undo Conversion
                            </Button>
                        )}
                    </div>
                    <Button
                        variant="outline"
                        onClick={() => router.push(`/leads/${leadId}/edit`)}
                    >
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                    </Button>
                    <Button variant="destructive" onClick={handleDelete}>
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Contact Information</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {lead.email && (
                                <div className="flex items-center gap-3">
                                    <Mail className="h-5 w-5 text-gray-400" />
                                    <div>
                                        <p className="text-sm text-gray-500">Email</p>
                                        <a
                                            href={`mailto:${lead.email}`}
                                            className="text-blue-600 hover:underline"
                                        >
                                            {lead.email}
                                        </a>
                                    </div>
                                </div>
                            )}

                            {lead.phone && (
                                <div className="flex items-center gap-3">
                                    <Phone className="h-5 w-5 text-gray-400" />
                                    <div>
                                        <p className="text-sm text-gray-500">Phone</p>
                                        <a
                                            href={`tel:${lead.phone}`}
                                            className="text-blue-600 hover:underline"
                                        >
                                            {lead.phone}
                                        </a>
                                    </div>
                                </div>
                            )}

                            {lead.designation && (
                                <div className="flex items-center gap-3">
                                    <User className="h-5 w-5 text-gray-400" />
                                    <div>
                                        <p className="text-sm text-gray-500">Designation</p>
                                        <p className="font-medium">{lead.designation}</p>
                                    </div>
                                </div>
                            )}

                            {lead.company && (
                                <div className="flex items-center gap-3">
                                    <Building className="h-5 w-5 text-gray-400" />
                                    <div>
                                        <p className="text-sm text-gray-500">Company</p>
                                        <p className="font-medium">{lead.company}</p>
                                    </div>
                                </div>
                            )}

                            {(lead.address || lead.city || lead.state || lead.country) && (
                                <div className="flex items-start gap-3">
                                    <MapPin className="h-5 w-5 text-gray-400 mt-0.5" />
                                    <div>
                                        <p className="text-sm text-gray-500">Address</p>
                                        <div className="font-medium">
                                            {lead.address && <p>{lead.address}</p>}
                                            <p>
                                                {[lead.city, lead.state, lead.zipCode]
                                                    .filter(Boolean)
                                                    .join(', ')}
                                            </p>
                                            {lead.country && <p>{lead.country}</p>}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {lead.notes && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Notes</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-gray-700 whitespace-pre-wrap">
                                    {typeof lead.notes === 'string' ? lead.notes : lead.notes?.text || JSON.stringify(lead.notes)}
                                </p>
                            </CardContent>
                        </Card>
                    )}

                    <Card>
                        <CardHeader>
                            <CardTitle>Activity Timeline</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {lead.activities && lead.activities.length > 0 ? (
                                <div className="space-y-4">
                                    {lead.activities.map((activity) => (
                                        <div
                                            key={activity.id}
                                            className="flex gap-4 border-l-2 border-gray-200 pl-4 pb-4"
                                        >
                                            <div className="flex-1 space-y-1">
                                                <div className="flex items-center gap-2 text-xs text-gray-500">
                                                    <span className="uppercase tracking-wide font-semibold text-gray-600">{activity.type}</span>
                                                    {activity.user && (
                                                        <span>· by <strong>{activity.user.firstName} {activity.user.lastName}</strong></span>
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

                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Lead Details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <p className="text-sm text-gray-500 mb-1">Status</p>
                                <Badge className={statusColors[lead.status]}>{lead.status}</Badge>
                            </div>

                            <div>
                                <p className="text-sm text-gray-500 mb-1">Priority</p>
                                <Badge className={priorityColors[lead.priority]}>
                                    {lead.priority}
                                </Badge>
                            </div>

                            <div>
                                <p className="text-sm text-gray-500 mb-1">Source</p>
                                <p className="font-medium">{lead.source}</p>
                            </div>

                            {Array.isArray(lead.tags) && lead.tags.length > 0 && (
                                <div>
                                    <p className="text-sm text-gray-500 mb-1">Tags</p>
                                    <div className="flex flex-wrap gap-2">
                                        {lead.tags.map((tag) => (
                                            <Badge key={tag} className="bg-gray-100 text-gray-700">{tag}</Badge>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {lead.assignedTo && (
                                <div>
                                    <p className="text-sm text-gray-500 mb-1">Assigned To</p>
                                    <p className="font-medium">
                                        {lead.assignedTo.firstName} {lead.assignedTo.lastName}
                                    </p>
                                </div>
                            )}

                            <div>
                                <p className="text-sm text-gray-500 mb-1">Created By</p>
                                <p className="font-medium">
                                    {lead.createdBy
                                        ? `${lead.createdBy.firstName} ${lead.createdBy.lastName}`
                                        : 'Unknown'}
                                </p>
                            </div>

                            <div>
                                <p className="text-sm text-gray-500 mb-1">Created At</p>
                                <div className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4 text-gray-400" />
                                    <p className="font-medium">
                                        {new Date(lead.createdAt).toLocaleDateString()}
                                    </p>
                                </div>
                            </div>

                            <div>
                                <p className="text-sm text-gray-500 mb-1">Last Updated</p>
                                <div className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4 text-gray-400" />
                                    <p className="font-medium">
                                        {new Date(lead.updatedAt).toLocaleDateString()}
                                    </p>
                                </div>
                            </div>

                            {lead.convertedAt && (
                                <div>
                                    <p className="text-sm text-gray-500 mb-1">Converted At</p>
                                    <div className="flex items-center gap-2">
                                        <Calendar className="h-4 w-4 text-gray-400" />
                                        <p className="font-medium">
                                            {new Date(lead.convertedAt).toLocaleDateString()}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
