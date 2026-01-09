'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
    DndContext,
    DragOverlay,
    closestCorners,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import {
    SortableContext,
    verticalListSortingStrategy,
    useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowLeft, Plus, Eye, Edit, Mail, Phone } from 'lucide-react';
import { toast } from 'sonner';

const STATUSES = [
    { id: 'NEW', label: 'New', color: 'bg-blue-50 border-blue-200' },
    { id: 'CONTACTED', label: 'Contacted', color: 'bg-yellow-50 border-yellow-200' },
    { id: 'QUALIFIED', label: 'Qualified', color: 'bg-purple-50 border-purple-200' },
    { id: 'NEGOTIATION', label: 'Negotiation', color: 'bg-orange-50 border-orange-200' },
    { id: 'WON', label: 'Won', color: 'bg-green-50 border-green-200' },
    { id: 'LOST', label: 'Lost', color: 'bg-red-50 border-red-200' },
    { id: 'UNQUALIFIED', label: 'Unqualified', color: 'bg-gray-50 border-gray-200' },
];

const priorityColors = {
    URGENT: 'bg-red-100 text-red-800',
    HIGH: 'bg-orange-100 text-orange-800',
    MEDIUM: 'bg-yellow-100 text-yellow-800',
    LOW: 'bg-green-100 text-green-800',
    VERY_LOW: 'bg-gray-100 text-gray-800',
    NONE: 'bg-gray-50 text-gray-600',
};

function LeadCard({ lead }) {
    const router = useRouter();
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: lead.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...attributes}
            className="bg-white p-4 rounded-lg border border-gray-200 hover:shadow-md transition-shadow"
        >
            <div className="space-y-3" {...listeners}>
                <div className="flex justify-between items-start cursor-move">
                    <h3 className="font-semibold text-sm">
                        {lead.firstName} {lead.lastName}
                    </h3>
                    <Badge className={priorityColors[lead.priority]} variant="secondary">
                        {lead.priority}
                    </Badge>
                </div>

                {lead.company && (
                    <p className="text-xs text-gray-600 cursor-move">{lead.company}</p>
                )}

                <div className="space-y-1 cursor-move">
                    {lead.email && (
                        <div className="flex items-center gap-2 text-xs text-gray-600">
                            <Mail className="h-3 w-3" />
                            <span className="truncate">{lead.email}</span>
                        </div>
                    )}
                    {lead.phone && (
                        <div className="flex items-center gap-2 text-xs text-gray-600">
                            <Phone className="h-3 w-3" />
                            <span>{lead.phone}</span>
                        </div>
                    )}
                </div>

                <div className="pt-3 border-t mt-3"></div>
            </div>

            <div
                className="flex gap-2"
                onMouseDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
            >
                <button
                    type="button"
                    className="flex-1 h-8 px-2 py-1 text-sm rounded-md hover:bg-gray-100 transition-colors flex items-center justify-center gap-1"
                    onClick={() => {
                        if (!lead?.id) {
                            console.error('Lead ID is missing');
                            return;
                        }
                        const path = `/leads/${lead.id}`;
                        console.log('View clicked - navigating to:', path);
                        router.push(path);
                    }}
                >
                    <Eye className="h-3 w-3" />
                    View
                </button>
                <button
                    type="button"
                    className="flex-1 h-8 px-2 py-1 text-sm rounded-md hover:bg-gray-100 transition-colors flex items-center justify-center gap-1"
                    onClick={() => {
                        if (!lead?.id) {
                            console.error('Lead ID is missing');
                            return;
                        }
                        const path = `/leads/${lead.id}/edit`;
                        console.log('Edit clicked - navigating to:', path);
                        router.push(path);
                    }}
                >
                    <Edit className="h-3 w-3" />
                    Edit
                </button>
            </div>
        </div>
    );
}

function KanbanColumn({ status, leads }) {
    const { setNodeRef } = useSortable({
        id: status.id,
        data: { type: 'column' },
    });

    return (
        <div className="flex-1 min-w-[280px]">
            <Card className={`h-full ${status.color}`}>
                <CardHeader className="pb-3">
                    <div className="flex justify-between items-center">
                        <CardTitle className="text-sm font-semibold">
                            {status.label}
                        </CardTitle>
                        <span className="text-xs bg-white px-2 py-1 rounded-full font-medium">
                            {leads.length}
                        </span>
                    </div>
                </CardHeader>
                <CardContent>
                    <div ref={setNodeRef} className="space-y-3 min-h-[400px]">
                        <SortableContext
                            items={leads.map((l) => l.id)}
                            strategy={verticalListSortingStrategy}
                        >
                            {leads.map((lead) => (
                                <LeadCard key={lead.id} lead={lead} />
                            ))}
                        </SortableContext>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

export default function KanbanPage() {
    const router = useRouter();
    const { user } = useAuth();
    const { handleError } = useApiErrorHandler();
    const [leads, setLeads] = useState([]);
    const [loading, setLoading] = useState(true);
    const [tagsFilterText, setTagsFilterText] = useState('');
    const [activeId, setActiveId] = useState(null);

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor)
    );

    useEffect(() => {
        fetchLeads();
    }, [tagsFilterText]);

    const fetchLeads = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams({ limit: '1000' });
            const tagsCsv = (tagsFilterText || '').split(',').map(t => t.trim()).filter(Boolean).join(',');
            if (tagsCsv) params.append('tags', tagsCsv);
            const response = await api.get(`/leads?${params.toString()}`);
            setLeads(response.data.leads);
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to view leads. Please contact your administrator.',
                default: 'Failed to fetch leads'
            });
        } finally {
            setLoading(false);
        }
    };

    const getLeadsByStatus = (statusId) => {
        return leads.filter((lead) => lead.status === statusId);
    };

    const handleDragStart = (event) => {
        setActiveId(event.active.id);
    };

    const handleDragEnd = async (event) => {
        const { active, over } = event;

        if (!over) {
            setActiveId(null);
            return;
        }

        const activeId = active.id;
        const overId = over.id;

        // Find the lead being dragged
        const activeLead = leads.find((lead) => lead.id === activeId);
        if (!activeLead) {
            setActiveId(null);
            return;
        }

        // Determine the target status
        let targetStatus;
        if (STATUSES.some((s) => s.id === overId)) {
            // Dropped on column
            targetStatus = overId;
        } else {
            // Dropped on another lead
            const overLead = leads.find((lead) => lead.id === overId);
            targetStatus = overLead?.status;
        }

        // Update lead status if it changed
        if (targetStatus && activeLead.status !== targetStatus) {
            // Optimistic update
            setLeads((prevLeads) =>
                prevLeads.map((lead) =>
                    lead.id === activeId ? { ...lead, status: targetStatus } : lead
                )
            );

            try {
                await api.put(`/leads/${activeId}`, { status: targetStatus });
                toast.success('Lead status updated');
            } catch (error) {
                handleError(error, {
                    permission: 'You do not have permission to update leads.',
                    default: 'Failed to update lead status'
                });
                // Revert on error
                setLeads((prevLeads) =>
                    prevLeads.map((lead) =>
                        lead.id === activeId ? { ...lead, status: activeLead.status } : lead
                    )
                );
            }
        }

        setActiveId(null);
    };

    const handleDragCancel = () => {
        setActiveId(null);
    };

    const activeLead = activeId ? leads.find((lead) => lead.id === activeId) : null;

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <div className="flex items-center gap-4">
                        <Button
                            variant="ghost"
                            onClick={() => router.push('/leads')}
                        >
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            List View
                        </Button>
                        <div>
                            <h1 className="text-3xl font-bold">Lead Pipeline</h1>
                            <p className="text-gray-600 mt-1">Drag and drop to update lead status</p>
                        </div>
                    </div>
                </div>
                <Button onClick={() => router.push('/leads/new')}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Lead
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Kanban Filters</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="kanban-tags">Tags</Label>
                            <Input
                                id="kanban-tags"
                                placeholder="vip, enterprise"
                                value={tagsFilterText}
                                onChange={(e) => setTagsFilterText(e.target.value)}
                            />
                            <p className="text-xs text-muted-foreground">Comma-separated tags</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <DndContext
                sensors={sensors}
                collisionDetection={closestCorners}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onDragCancel={handleDragCancel}
            >
                <div className="flex gap-4 overflow-x-auto pb-4">
                    {STATUSES.map((status) => (
                        <KanbanColumn
                            key={status.id}
                            status={status}
                            leads={getLeadsByStatus(status.id)}
                        />
                    ))}
                </div>

                <DragOverlay>
                    {activeLead ? (
                        <div className="bg-white p-4 rounded-lg border-2 border-blue-500 shadow-lg rotate-3">
                            <h3 className="font-semibold text-sm">
                                {activeLead.firstName} {activeLead.lastName}
                            </h3>
                            {activeLead.company && (
                                <p className="text-xs text-gray-600 mt-1">{activeLead.company}</p>
                            )}
                        </div>
                    ) : null}
                </DragOverlay>
            </DndContext>
        </div>
    );
}
