'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import { usePermissions } from '@/hooks/usePermissions';
import api from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Plus, Search, DollarSign, TrendingUp, Award, XCircle, Eye, Edit, Trash2, LayoutGrid } from 'lucide-react';
import { toast } from 'sonner';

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

const OpportunitiesPage = () => {
    const router = useRouter();
    const { user } = useAuth();
    const { handleError } = useApiErrorHandler();
    const { hasPermission, hasAnyPermission } = usePermissions();
    const [opportunities, setOpportunities] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [stageFilter, setStageFilter] = useState('ALL');
    const [sourceFilter, setSourceFilter] = useState('ALL');
    const [priorityFilter, setPriorityFilter] = useState('ALL');
    const [tagsFilterText, setTagsFilterText] = useState('');
    const [tagSuggestions, setTagSuggestions] = useState([]);
    const [showTagSuggestions, setShowTagSuggestions] = useState(false);
    const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
    const [deletingId, setDeletingId] = useState(null);
    const [staff, setStaff] = useState([]);
    const [reassigningId, setReassigningId] = useState(null);
    const [hasOpportunitiesPermission, setHasOpportunitiesPermission] = useState(true);

    // Check if user has any permission for opportunities modules module
    useEffect(() => {
        if (user) {
            const hasPermission = hasAnyPermission('opportunities');
            setHasOpportunitiesPermission(hasPermission);
            if (!hasPermission) {
                toast.error('You do not have permission to view opportunities. Please contact your administrator.');
            }
        }
    }, [user, hasAnyPermission]);

    // Check preference and redirect to kanban if needed
    useEffect(() => {
        if (user?.preferences?.opportunitiesView === 'kanban') {
            router.push('/opportunities/kanban');
        }
    }, [user, router]);

    useEffect(() => {
        if (hasOpportunitiesPermission) {
            fetchOpportunities();
            fetchStats();
            fetchStaff();
        }
    }, [pagination.page, stageFilter, sourceFilter, priorityFilter, searchQuery, tagsFilterText, hasOpportunitiesPermission]);

    const fetchStaff = async () => {
        try {
            const response = await api.get('/organization/staff-for-assignment');
            setStaff(response.data?.staff || response.staff || []);
        } catch (error) {
            // Silently fail for staff fetch - it's not critical
        }
    };

    const fetchOpportunities = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams();

            if (searchQuery) params.append('search', searchQuery);
            if (stageFilter !== 'ALL') params.append('stage', stageFilter);
            if (sourceFilter !== 'ALL') params.append('source', sourceFilter);
            if (priorityFilter !== 'ALL') params.append('priority', priorityFilter);
            if (tagsFilterText.trim()) params.append('tags', tagsFilterText);
            params.append('page', pagination.page.toString());
            params.append('limit', pagination.limit.toString());

            const response = await api.get(`/opportunities?${params}`);
            const payload = response.data || response;
            const data = payload.data || payload;
            setOpportunities(data.opportunities || []);
            setPagination(data.pagination || { page: 1, limit: 10, total: 0, pages: 0 });

            const allTags = (data.opportunities || [])
                .flatMap(o => Array.isArray(o.tags) ? o.tags : [])
                .map(t => t.trim())
                .filter(Boolean);
            const unique = Array.from(new Set(allTags)).sort((a, b) => a.localeCompare(b));
            setTagSuggestions(unique);
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to view opportunities. Please contact your administrator.',
                default: 'Failed to fetch opportunities'
            });
        } finally {
            setLoading(false);
        }
    };

    const fetchStats = async () => {
        try {
            const response = await api.get('/opportunities/stats');
            setStats(response.data.stats);
        } catch (error) {
            // Silently fail for stats - not critical
        }
    };

    const handleDelete = async (id) => {
        if (deletingId === id) return;
        if (!confirm('Are you sure you want to delete this opportunity?')) return;
        try {
            setDeletingId(id);
            await api.delete(`/opportunities/${id}`);
            await fetchOpportunities();
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to delete opportunities.',
                default: 'Failed to delete opportunity'
            });
        } finally {
            setDeletingId(null);
        }
    };

    const handleReassign = async (opportunityId, newAssignedToId) => {
        try {
            setReassigningId(opportunityId);
            await api.put(`/opportunities/${opportunityId}`, {
                assignedToId: newAssignedToId || null
            });
            await fetchOpportunities();
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to reassign opportunities.',
                default: 'Error reassigning opportunity'
            });
        } finally {
            setReassigningId(null);
        }
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR'
        }).format(amount || 0);
    };

    const formatStage = (stage) => {
        return stage.split('_').map(word => word.charAt(0) + word.slice(1).toLowerCase()).join(' ');
    };

    return (
        <div className="p-6 space-y-6">
            {/* Header */}
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold">Opportunities</h1>
                    <p className="text-muted-foreground">Manage your sales opportunities</p>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        onClick={() => router.push('/opportunities/kanban')}
                        disabled={!hasOpportunitiesPermission}
                    >
                        <LayoutGrid className="h-4 w-4 mr-2" />
                        Kanban View
                    </Button>
                    <Button
                        onClick={() => router.push('/opportunities/new')}
                        disabled={!hasPermission('opportunities', 'create')}
                    >
                        <Plus className="mr-2 h-4 w-4" />
                        New Opportunity
                    </Button>
                </div>
            </div>

            {!hasOpportunitiesPermission ? (
                <Card>
                    <CardContent className="pt-6">
                        <div className="text-center py-12">
                            <p className="text-lg text-gray-600">You do not have permission to view opportunities.</p>
                            <p className="text-sm text-gray-500 mt-2">Please contact your administrator.</p>
                        </div>
                    </CardContent>
                </Card>
            ) : (
                <>

                    {/* Stats Cards */}
                    {stats && (
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Total Value</CardTitle>
                                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{formatCurrency(stats.totalValue)}</div>
                                    <p className="text-xs text-muted-foreground">{stats.total} opportunities</p>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Closed Won</CardTitle>
                                    <Award className="h-4 w-4 text-green-600" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{formatCurrency(stats.closedWonValue)}</div>
                                    <p className="text-xs text-muted-foreground">{stats.closedWon} won</p>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Win Rate</CardTitle>
                                    <TrendingUp className="h-4 w-4 text-blue-600" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{stats.winRate}%</div>
                                    <p className="text-xs text-muted-foreground">Conversion rate</p>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Closed Lost</CardTitle>
                                    <XCircle className="h-4 w-4 text-red-600" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{stats.closedLost}</div>
                                    <p className="text-xs text-muted-foreground">Lost deals</p>
                                </CardContent>
                            </Card>
                        </div>
                    )}

                    {/* Filters */}
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle>Filters</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                                <div className="space-y-1">
                                    <Label htmlFor="search" className="text-sm font-medium">Search</Label>
                                    <div className="relative">
                                        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input
                                            id="search"
                                            placeholder="Search opportunities..."
                                            className="pl-8 w-full"
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1">
                                    <Label htmlFor="stage" className="text-sm font-medium">Stage</Label>
                                    <Select value={stageFilter} onValueChange={setStageFilter}>
                                        <SelectTrigger id="stage" className="h-10 w-full">
                                            <SelectValue placeholder="All Stages" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="ALL">All Stages</SelectItem>
                                            <SelectItem value="QUALIFICATION">Qualification</SelectItem>
                                            <SelectItem value="NEEDS_ANALYSIS">Needs Analysis</SelectItem>
                                            <SelectItem value="PROPOSAL">Proposal</SelectItem>
                                            <SelectItem value="NEGOTIATION">Negotiation</SelectItem>
                                            <SelectItem value="CLOSED_WON">Closed Won</SelectItem>
                                            <SelectItem value="CLOSED_LOST">Closed Lost</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-1">
                                    <Label htmlFor="source" className="text-sm font-medium">Source</Label>
                                    <Select value={sourceFilter} onValueChange={setSourceFilter}>
                                        <SelectTrigger id="source" className="h-10 w-full">
                                            <SelectValue placeholder="All Sources" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="ALL">All Sources</SelectItem>
                                            <SelectItem value="LEAD_CONVERSION">Lead Conversion</SelectItem>
                                            <SelectItem value="WEBSITE">Website</SelectItem>
                                            <SelectItem value="REFERRAL">Referral</SelectItem>
                                            <SelectItem value="PARTNER">Partner</SelectItem>
                                            <SelectItem value="CAMPAIGN">Campaign</SelectItem>
                                            <SelectItem value="COLD_CALL">Cold Call</SelectItem>
                                            <SelectItem value="OTHER">Other</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-1">
                                    <Label htmlFor="priority" className="text-sm font-medium">Priority</Label>
                                    <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                                        <SelectTrigger id="priority" className="h-10 w-full">
                                            <SelectValue placeholder="All Priorities" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="ALL">All Priorities</SelectItem>
                                            <SelectItem value="URGENT">Urgent</SelectItem>
                                            <SelectItem value="HIGH">High</SelectItem>
                                            <SelectItem value="MEDIUM">Medium</SelectItem>
                                            <SelectItem value="LOW">Low</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="relative space-y-1">
                                    <Label htmlFor="tags" className="text-sm font-medium">Tags</Label>
                                    <Input
                                        id="tags"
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
                        </CardContent>
                    </Card>

                    {/* Opportunities Table */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Opportunities</CardTitle>
                            <CardDescription>Total: {pagination.total}</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {loading ? (
                                <div className="text-center py-8">Loading opportunities...</div>
                            ) : opportunities.length === 0 ? (
                                <div className="text-center py-8 text-muted-foreground">
                                    No opportunities found. Create your first opportunity to get started!
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead>
                                            <tr className="border-b">
                                                <th className="text-left p-2">Name</th>
                                                <th className="text-left p-2">Amount</th>
                                                <th className="text-left p-2">Stage</th>
                                                <th className="text-left p-2">Probability</th>
                                                <th className="text-left p-2">Priority</th>
                                                <th className="text-left p-2">Contact</th>
                                                <th className="text-left p-2">Assigned To</th>
                                                <th className="text-left p-2">Tags</th>
                                                <th className="text-left p-2">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {opportunities.map((opp) => (
                                                <tr key={opp.id} className="border-b hover:bg-muted/50">
                                                    <td className="p-2">
                                                        <div>
                                                            <div className="font-medium">{opp.name}</div>
                                                            {opp.company && <div className="text-sm text-muted-foreground">{opp.company}</div>}
                                                        </div>
                                                    </td>
                                                    <td className="p-2 font-medium">{formatCurrency(opp.amount)}</td>
                                                    <td className="p-2">
                                                        <Badge className={stageColors[opp.stage]}>{formatStage(opp.stage)}</Badge>
                                                    </td>
                                                    <td className="p-2">{opp.probability}%</td>
                                                    <td className="p-2">
                                                        <Badge className={priorityColors[opp.priority]}>{opp.priority}</Badge>
                                                    </td>
                                                    <td className="p-2">
                                                        {opp.contactName && (
                                                            <div>
                                                                <div className="text-sm">{opp.contactName}</div>
                                                                {opp.contactEmail && <div className="text-xs text-muted-foreground">{opp.contactEmail}</div>}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="p-2">
                                                        <Select
                                                            value={opp.assignedToId || 'unassigned'}
                                                            onValueChange={(value) => handleReassign(opp.id, value === 'unassigned' ? null : value)}
                                                            disabled={reassigningId === opp.id || !hasPermission('opportunities', 'update')}
                                                        >
                                                            <SelectTrigger className="w-40 h-8">
                                                                <SelectValue />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value="unassigned">Unassigned</SelectItem>
                                                                {staff.map((staffMember) => (
                                                                    <SelectItem key={staffMember.id} value={staffMember.id}>
                                                                        {staffMember.firstName} {staffMember.lastName}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                    </td>
                                                    <td className="p-2">
                                                        {opp.tags && opp.tags.length > 0 && (
                                                            <div className="flex gap-1 flex-wrap">
                                                                {opp.tags.slice(0, 2).map((tag, idx) => (
                                                                    <Badge key={idx} variant="outline" className="text-xs">{tag}</Badge>
                                                                ))}
                                                                {opp.tags.length > 2 && (
                                                                    <Badge variant="outline" className="text-xs">+{opp.tags.length - 2}</Badge>
                                                                )}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="p-2">
                                                        <div className="flex items-center gap-2 justify-start">
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                onClick={() => router.push(`/opportunities/${opp.id}`)}
                                                                disabled={!hasPermission('opportunities', 'read')}
                                                                title={!hasPermission('opportunities', 'read') ? 'No permission' : 'View'}
                                                            >
                                                                <Eye className="h-4 w-4" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                onClick={() => router.push(`/opportunities/${opp.id}/edit`)}
                                                                disabled={!hasPermission('opportunities', 'update')}
                                                                title={!hasPermission('opportunities', 'update') ? 'No permission' : 'Edit'}
                                                            >
                                                                <Edit className="h-4 w-4" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                onClick={() => handleDelete(opp.id)}
                                                                disabled={deletingId === opp.id || !hasPermission('opportunities', 'delete')}
                                                                title={!hasPermission('opportunities', 'delete') ? 'No permission' : 'Delete'}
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
                            )}

                            {/* Pagination */}
                            {pagination.pages > 1 && (
                                <div className="flex justify-between items-center mt-4">
                                    <div className="text-sm text-muted-foreground">
                                        Page {pagination.page} of {pagination.pages}
                                    </div>
                                    <div className="flex gap-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setPagination({ ...pagination, page: pagination.page - 1 })}
                                            disabled={pagination.page === 1}
                                        >
                                            Previous
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setPagination({ ...pagination, page: pagination.page + 1 })}
                                            disabled={pagination.page === pagination.pages}
                                        >
                                            Next
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </>
            )}
        </div>
    );
};

export default OpportunitiesPage;
