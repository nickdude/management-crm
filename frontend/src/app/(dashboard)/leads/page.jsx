'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import { usePermissions } from '@/hooks/usePermissions';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, Eye, Edit, Trash2, LayoutGrid, ArrowRightCircle, Upload } from 'lucide-react';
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

export default function LeadsPage() {
    const router = useRouter();
    const { user } = useAuth();
    const { handleError } = useApiErrorHandler();
    const { hasPermission, hasAnyPermission } = usePermissions();
    const [leads, setLeads] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [sourceFilter, setSourceFilter] = useState('ALL');
    const [priorityFilter, setPriorityFilter] = useState('ALL');
    const [tagsFilterText, setTagsFilterText] = useState('');
    const [tagSuggestions, setTagSuggestions] = useState([]);
    const [showTagSuggestions, setShowTagSuggestions] = useState(false);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [convertingId, setConvertingId] = useState(null);
    const [staff, setStaff] = useState([]);
    const [reassigningId, setReassigningId] = useState(null);
    const [hasLeadsPermission, setHasLeadsPermission] = useState(true);

    // Check preference and redirect to kanban if needed
    useEffect(() => {
        if (user?.preferences?.leadsView === 'kanban') {
            router.push('/leads/kanban');
        }
    }, [user, router]);

    // Check if user has any permission for leads module
    useEffect(() => {
        if (user) {
            const hasPermission = hasAnyPermission('leads');
            setHasLeadsPermission(hasPermission);
            if (!hasPermission) {
                toast.error('You do not have permission to view leads. Please contact your administrator.');
            }
        }
    }, [user, hasAnyPermission]);

    const fetchLeads = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams({
                page: page.toString(),
                limit: '10',
            });

            if (search) params.append('search', search);
            const normalize = (v) => (v === 'ALL' ? '' : v);
            const s = normalize(statusFilter);
            const src = normalize(sourceFilter);
            const p = normalize(priorityFilter);
            if (s) params.append('status', s);
            if (src) params.append('source', src);
            if (p) params.append('priority', p);
            const tagsCsv = (tagsFilterText || '').split(',').map(t => t.trim()).filter(Boolean).join(',');
            if (tagsCsv) params.append('tags', tagsCsv);

            const response = await api.get(`/leads?${params.toString()}`);
            setLeads(response.data.leads);
            setTotalPages(response.data.pagination.totalPages);

            const allTags = (response.data.leads || [])
                .flatMap(l => Array.isArray(l.tags) ? l.tags : [])
                .map(t => t.trim())
                .filter(Boolean);
            const uniqueTags = Array.from(new Set(allTags)).sort((a, b) => a.localeCompare(b));
            setTagSuggestions(uniqueTags);
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to view leads. Please contact your administrator.',
                default: 'Failed to fetch leads'
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (hasLeadsPermission) {
            fetchLeads();
            fetchStaff();
        }
    }, [page, statusFilter, sourceFilter, priorityFilter, tagsFilterText, search, hasLeadsPermission]);

    const fetchStaff = async () => {
        try {
            const response = await api.get('/organization/staff-for-assignment');
            setStaff(response.data?.staff || response.staff || []);
        } catch (error) {
            // Silently fail for staff fetch - it's not critical
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        setPage(1);
    };

    const handleDelete = async (id) => {
        if (!confirm('Are you sure you want to delete this lead?')) return;

        try {
            await api.delete(`/leads/${id}`);
            toast.success('Lead deleted successfully');
            fetchLeads();
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to delete leads.',
                default: 'Failed to delete lead'
            });
        }
    };

    const handleConvert = async (id) => {
        if (convertingId === id) return;
        try {
            setConvertingId(id);
            await api.post(`/leads/${id}/convert`);
            toast.success('Lead converted to opportunity');
            // Update the lead in place instead of refetching
            setLeads(leads.map(lead =>
                lead.id === id
                    ? { ...lead, convertedAt: new Date().toISOString() }
                    : lead
            ));
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to convert leads.',
                default: error.message || 'Failed to convert lead'
            });
        } finally {
            setConvertingId(null);
        }
    };

    const handleUndoConvert = async (id) => {
        if (convertingId === id) return;
        try {
            setConvertingId(id);
            await api.post(`/leads/${id}/undo-conversion`);
            toast.success('Lead conversion reverted');
            // Update the lead in place instead of refetching
            setLeads(leads.map(lead =>
                lead.id === id
                    ? { ...lead, convertedAt: null, status: 'CONTACTED' }
                    : lead
            ));
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to undo lead conversion.',
                default: error.message || 'Failed to undo conversion'
            });
        } finally {
            setConvertingId(null);
        }
    };

    const handleReassign = async (leadId, newAssignedToId) => {
        try {
            setReassigningId(leadId);

            // Update UI optimistically
            setLeads(prevLeads =>
                prevLeads.map(lead =>
                    lead.id === leadId
                        ? { ...lead, assignedToId: newAssignedToId || null }
                        : lead
                )
            );

            await api.put(`/leads/${leadId}`, {
                assignedToId: newAssignedToId || null
            });
            toast.success('Lead reassigned successfully');

            // Refetch to ensure data is in sync
            fetchLeads();
        } catch (error) {
            // Revert optimistic update on error
            fetchLeads();
            handleError(error, {
                permission: 'You do not have permission to reassign leads.',
                default: 'Failed to reassign lead'
            });
        } finally {
            setReassigningId(null);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold">Leads</h1>
                    <p className="text-gray-600 mt-1">Manage your sales leads</p>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        onClick={() => router.push('/leads/kanban')}
                        disabled={!hasLeadsPermission}
                    >
                        <LayoutGrid className="h-4 w-4 mr-2" />
                        Kanban View
                    </Button>
                    <Button
                        variant="outline"
                        onClick={() => router.push('/leads/import')}
                        disabled={!hasPermission('leads', 'create')}
                    >
                        <Upload className="h-4 w-4 mr-2" />
                        Import
                    </Button>
                    <Button
                        onClick={() => router.push('/leads/new')}
                        disabled={!hasPermission('leads', 'create')}
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Lead
                    </Button>
                </div>
            </div>

            {!hasLeadsPermission ? (
                <Card>
                    <CardContent className="pt-6">
                        <div className="text-center py-12">
                            <p className="text-lg text-gray-600">You do not have permission to view leads.</p>
                            <p className="text-sm text-gray-500 mt-2">Please contact your administrator.</p>
                        </div>
                    </CardContent>
                </Card>
            ) : (
                <>
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle>Filters</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <form onSubmit={handleSearch} className="space-y-3">
                                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                                    <div className="space-y-1">
                                        <Label htmlFor="search" className="text-sm font-medium">Search</Label>
                                        <div className="relative">
                                            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                            <Input
                                                id="search"
                                                placeholder="Search leads..."
                                                value={search}
                                                onChange={(e) => {
                                                    setSearch(e.target.value);
                                                    setPage(1);
                                                }}
                                                className="pl-9 w-full"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1">
                                        <Label htmlFor="status" className="text-sm font-medium">Status</Label>
                                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                                            <SelectTrigger id="status" className="h-10 w-full">
                                                <SelectValue placeholder="Status" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="ALL">All Status</SelectItem>
                                                <SelectItem value="NEW">New</SelectItem>
                                                <SelectItem value="CONTACTED">Contacted</SelectItem>
                                                <SelectItem value="QUALIFIED">Qualified</SelectItem>
                                                <SelectItem value="NEGOTIATION">Negotiation</SelectItem>
                                                <SelectItem value="WON">Won</SelectItem>
                                                <SelectItem value="LOST">Lost</SelectItem>
                                                <SelectItem value="UNQUALIFIED">Unqualified</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-1">
                                        <Label htmlFor="source" className="text-sm font-medium">Source</Label>
                                        <Select value={sourceFilter} onValueChange={setSourceFilter}>
                                            <SelectTrigger id="source" className="h-10 w-full">
                                                <SelectValue placeholder="Source" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="ALL">All Sources</SelectItem>
                                                <SelectItem value="WEBSITE">Website</SelectItem>
                                                <SelectItem value="REFERRAL">Referral</SelectItem>
                                                <SelectItem value="SOCIAL_MEDIA">Social Media</SelectItem>
                                                <SelectItem value="EMAIL_CAMPAIGN">Email Campaign</SelectItem>
                                                <SelectItem value="COLD_CALL">Cold Call</SelectItem>
                                                <SelectItem value="EVENT">Event</SelectItem>
                                                <SelectItem value="PARTNER">Partner</SelectItem>
                                                <SelectItem value="OTHER">Other</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-1">
                                        <Label htmlFor="priority" className="text-sm font-medium">Priority</Label>
                                        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                                            <SelectTrigger id="priority" className="h-10 w-full">
                                                <SelectValue placeholder="Priority" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="ALL">All Priorities</SelectItem>
                                                <SelectItem value="URGENT">Urgent</SelectItem>
                                                <SelectItem value="HIGH">High</SelectItem>
                                                <SelectItem value="MEDIUM">Medium</SelectItem>
                                                <SelectItem value="LOW">Low</SelectItem>
                                                <SelectItem value="VERY_LOW">Very Low</SelectItem>
                                                <SelectItem value="NONE">None</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="relative space-y-1">
                                        <Label htmlFor="tagsFilter" className="text-sm font-medium">Tags</Label>
                                        <Input
                                            id="tagsFilter"
                                            placeholder="Type to filter tags"
                                            className="w-full"
                                            value={tagsFilterText}
                                            onChange={(e) => {
                                                setTagsFilterText(e.target.value);
                                                setShowTagSuggestions(true);
                                            }}
                                            onFocus={() => setShowTagSuggestions(true)}
                                            onBlur={() => setTimeout(() => setShowTagSuggestions(false), 120)}
                                        />
                                        {showTagSuggestions && tagSuggestions.length > 0 && (
                                            <div className="absolute z-10 mt-1 w-full rounded-md border bg-white shadow-sm max-h-40 overflow-auto">
                                                {(() => {
                                                    const parts = tagsFilterText.split(',');
                                                    const current = parts[parts.length - 1].trim().toLowerCase();
                                                    const existing = parts.slice(0, -1).map(p => p.trim()).filter(Boolean);
                                                    return tagSuggestions
                                                        .filter(t => !existing.includes(t))
                                                        .filter(t => !current || t.toLowerCase().includes(current))
                                                        .slice(0, 8)
                                                        .map((t) => (
                                                            <button
                                                                key={t}
                                                                type="button"
                                                                className="w-full text-left px-3 py-2 hover:bg-muted/50 text-sm"
                                                                onMouseDown={(e) => e.preventDefault()}
                                                                onClick={() => {
                                                                    const pre = existing.join(', ');
                                                                    const next = pre ? `${pre}, ${t}` : t;
                                                                    setTagsFilterText(next + ', ');
                                                                    setShowTagSuggestions(true);
                                                                }}
                                                            >
                                                                {t}
                                                            </button>
                                                        ));
                                                })()}
                                            </div>
                                        )}
                                    </div>
                                </div>

                            </form>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Leads</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {loading ? (
                                <div className="text-center py-8">Loading leads...</div>
                            ) : leads.length === 0 ? (
                                <div className="text-center py-12">
                                    <p className="text-muted-foreground">No leads found</p>
                                    <Button
                                        className="mt-4"
                                        onClick={() => router.push('/leads/new')}
                                    >
                                        <Plus className="h-4 w-4 mr-2" />
                                        Create your first lead
                                    </Button>
                                </div>
                            ) : (
                                <>
                                    <div className="overflow-x-auto">
                                        <table className="w-full">
                                            <thead>
                                                <tr className="border-b">
                                                    <th className="text-left p-2">Name</th>
                                                    <th className="text-left p-2">Contact</th>
                                                    <th className="text-left p-2">Status</th>
                                                    <th className="text-left p-2">Priority</th>
                                                    <th className="text-left p-2">Source</th>
                                                    <th className="text-left p-2">Tags</th>
                                                    <th className="text-left p-2">Assigned To</th>
                                                    <th className="text-left p-2 text-right">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {leads.map((lead) => (
                                                    <tr key={lead.id} className="border-b hover:bg-muted/50">
                                                        <td className="p-2">
                                                            <div className="font-medium">{lead.firstName} {lead.lastName}</div>
                                                            {lead.company && (
                                                                <div className="text-sm text-muted-foreground">{lead.company}</div>
                                                            )}
                                                        </td>
                                                        <td className="p-2">
                                                            <div className="text-sm">
                                                                <div>{lead.email || '-'}</div>
                                                                <div className="text-muted-foreground text-xs">{lead.phone || '-'}</div>
                                                            </div>
                                                        </td>
                                                        <td className="p-2">
                                                            <Badge className={statusColors[lead.status]}>{lead.status}</Badge>
                                                        </td>
                                                        <td className="p-2">
                                                            <Badge className={priorityColors[lead.priority]}>{lead.priority}</Badge>
                                                        </td>
                                                        <td className="p-2 text-sm text-muted-foreground">{lead.source || '-'}</td>
                                                        <td className="p-2">
                                                            {Array.isArray(lead.tags) && lead.tags.length > 0 ? (
                                                                <div className="flex gap-1 flex-wrap">
                                                                    {lead.tags.slice(0, 2).map((tag) => (
                                                                        <Badge key={tag} variant="outline" className="text-xs">
                                                                            {tag}
                                                                        </Badge>
                                                                    ))}
                                                                    {lead.tags.length > 2 && (
                                                                        <Badge variant="outline" className="text-xs">+{lead.tags.length - 2}</Badge>
                                                                    )}
                                                                </div>
                                                            ) : (
                                                                <span className="text-muted-foreground">-</span>
                                                            )}
                                                        </td>
                                                        <td className="p-2 text-sm">
                                                            <Select
                                                                value={lead.assignedToId || 'unassigned'}
                                                                onValueChange={(value) => handleReassign(lead.id, value === 'unassigned' ? '' : value)}
                                                                disabled={reassigningId === lead.id || !hasPermission('leads', 'update')}
                                                            >
                                                                <SelectTrigger className="w-40 h-8 text-xs">
                                                                    <SelectValue placeholder="Assign" />
                                                                </SelectTrigger>
                                                                <SelectContent>
                                                                    <SelectItem value="unassigned">Unassigned</SelectItem>
                                                                    {staff.map((s) => (
                                                                        <SelectItem key={s.id} value={s.id}>
                                                                            {s.firstName} {s.lastName}
                                                                        </SelectItem>
                                                                    ))}
                                                                </SelectContent>
                                                            </Select>
                                                        </td>
                                                        <td className="p-2 text-right">
                                                            <div className="flex justify-end gap-2">
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    onClick={() => router.push(`/leads/${lead.id}`)}
                                                                    disabled={!hasPermission('leads', 'read')}
                                                                    title={!hasPermission('leads', 'read') ? 'No permission' : 'View lead'}
                                                                >
                                                                    <Eye className="h-4 w-4" />
                                                                </Button>
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    onClick={() => router.push(`/leads/${lead.id}/edit`)}
                                                                    disabled={!hasPermission('leads', 'update')}
                                                                    title={!hasPermission('leads', 'update') ? 'No permission' : 'Edit lead'}
                                                                >
                                                                    <Edit className="h-4 w-4" />
                                                                </Button>
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    onClick={() => handleConvert(lead.id)}
                                                                    disabled={!!lead.convertedAt || convertingId === lead.id || !hasPermission('leads', 'update')}
                                                                    title={!hasPermission('leads', 'update') ? 'No permission' : lead.convertedAt ? 'Already converted' : 'Convert to opportunity'}
                                                                >
                                                                    <ArrowRightCircle className="h-4 w-4 text-emerald-600" />
                                                                </Button>
                                                                {lead.convertedAt && (
                                                                    <Button
                                                                        variant="ghost"
                                                                        size="icon"
                                                                        onClick={() => handleUndoConvert(lead.id)}
                                                                        disabled={convertingId === lead.id || !hasPermission('leads', 'update')}
                                                                        title={!hasPermission('leads', 'update') ? 'No permission' : 'Undo conversion'}
                                                                    >
                                                                        <ArrowRightCircle className="h-4 w-4 text-orange-600 rotate-180" />
                                                                    </Button>
                                                                )}
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    onClick={() => handleDelete(lead.id)}
                                                                    disabled={!hasPermission('leads', 'delete')}
                                                                    title={!hasPermission('leads', 'delete') ? 'No permission' : 'Delete lead'}
                                                                >
                                                                    <Trash2 className="h-4 w-4 text-red-600" />
                                                                </Button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>

                                    {totalPages > 1 && (
                                        <div className="flex justify-center items-center gap-4 p-4 border-t">
                                            <Button
                                                variant="outline"
                                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                                disabled={page === 1}
                                            >
                                                Previous
                                            </Button>
                                            <span className="text-sm text-gray-600">
                                                Page {page} of {totalPages}
                                            </span>
                                            <Button
                                                variant="outline"
                                                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                                disabled={page === totalPages}
                                            >
                                                Next
                                            </Button>
                                        </div>
                                    )}
                                </>
                            )}
                        </CardContent>
                    </Card>
                </>
            )}
        </div>
    );
}
