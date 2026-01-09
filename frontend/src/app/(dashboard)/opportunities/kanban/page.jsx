'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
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
import { ArrowLeft, Plus, Eye, Edit, DollarSign } from 'lucide-react';
import { toast } from 'sonner';

const STAGES = [
    { value: 'QUALIFICATION', label: 'Qualification', color: 'bg-gray-50 border-gray-200' },
    { value: 'NEEDS_ANALYSIS', label: 'Needs Analysis', color: 'bg-blue-50 border-blue-200' },
    { value: 'PROPOSAL', label: 'Proposal', color: 'bg-purple-50 border-purple-200' },
    { value: 'NEGOTIATION', label: 'Negotiation', color: 'bg-orange-50 border-orange-200' },
    { value: 'CLOSED_WON', label: 'Closed Won', color: 'bg-green-50 border-green-200' },
    { value: 'CLOSED_LOST', label: 'Closed Lost', color: 'bg-red-50 border-red-200' }
];

const priorityColors = {
    URGENT: 'bg-red-100 text-red-800',
    HIGH: 'bg-orange-100 text-orange-800',
    MEDIUM: 'bg-yellow-100 text-yellow-800',
    LOW: 'bg-green-100 text-green-800',
};

function OpportunityCard({ opportunity }) {
    const router = useRouter();
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: opportunity.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            notation: 'compact',
            maximumFractionDigits: 1
        }).format(amount || 0);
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
                        {opportunity.name}
                    </h3>
                    <Badge className={priorityColors[opportunity.priority]} variant="secondary">
                        {opportunity.priority}
                    </Badge>
                </div>

                {opportunity.company && (
                    <p className="text-xs text-gray-600 cursor-move">{opportunity.company}</p>
                )}

                <div className="space-y-1 cursor-move">
                    <div className="flex items-center gap-2 text-sm">
                        <DollarSign className="h-3 w-3 text-gray-600" />
                        <span className="font-medium">{formatCurrency(opportunity.amount)}</span>
                        <span className="text-xs text-gray-600 ml-auto">{opportunity.probability}%</span>
                    </div>
                </div>

                {opportunity.contactName && (
                    <p className="text-xs text-gray-600 cursor-move">👤 {opportunity.contactName}</p>
                )}

                {opportunity.assignedTo && (
                    <p className="text-xs text-gray-600 cursor-move">Assigned to {opportunity.assignedTo.firstName} {opportunity.assignedTo.lastName}</p>
                )}

                {opportunity.tags && opportunity.tags.length > 0 && (
                    <div className="flex gap-1 flex-wrap cursor-move">
                        {opportunity.tags.slice(0, 2).map((tag, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">
                                {tag}
                            </Badge>
                        ))}
                        {opportunity.tags.length > 2 && (
                            <Badge variant="outline" className="text-xs">
                                +{opportunity.tags.length - 2}
                            </Badge>
                        )}
                    </div>
                )}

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
                        if (!opportunity?.id) {
                            console.error('Opportunity ID is missing');
                            return;
                        }
                        const path = `/opportunities/${opportunity.id}`;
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
                        if (!opportunity?.id) {
                            console.error('Opportunity ID is missing');
                            return;
                        }
                        const path = `/opportunities/${opportunity.id}/edit`;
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

function KanbanColumn({ stage, opportunities }) {
    const { setNodeRef } = useSortable({
        id: stage.value,
        data: { type: 'column' },
    });

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            notation: 'compact',
            maximumFractionDigits: 1
        }).format(amount || 0);
    };

    const stageTotal = opportunities.reduce((sum, opp) => sum + (opp.amount || 0), 0);

    return (
        <div className="flex-1 min-w-[280px]">
            <Card className={`h-full ${stage.color}`}>
                <CardHeader className="pb-3">
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle className="text-sm font-semibold">
                                {stage.label}
                            </CardTitle>
                            <div className="text-xs text-muted-foreground mt-1">
                                {opportunities.length} opportunity
                            </div>
                        </div>
                        <div className="text-right">
                            <span className="text-xs bg-white px-2 py-1 rounded-full font-medium">
                                {formatCurrency(stageTotal)}
                            </span>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div ref={setNodeRef} className="space-y-3 min-h-[400px]">
                        <SortableContext
                            items={opportunities.map((o) => o.id)}
                            strategy={verticalListSortingStrategy}
                        >
                            {opportunities.map((opportunity) => (
                                <OpportunityCard key={opportunity.id} opportunity={opportunity} />
                            ))}
                        </SortableContext>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

const OpportunityKanbanPage = () => {
    const router = useRouter();
    const { user } = useAuth();
    const { handleError } = useApiErrorHandler();
    const [opportunities, setOpportunities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [tagsFilterText, setTagsFilterText] = useState('');
    const [activeId, setActiveId] = useState(null);

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor)
    );

    const fetchOpportunities = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams({ limit: '1000' });
            const tagsCsv = (tagsFilterText || '').split(',').map(t => t.trim()).filter(Boolean).join(',');
            if (tagsCsv) params.append('tags', tagsCsv);
            const response = await api.get(`/opportunities?${params.toString()}`);
            setOpportunities(response.data.opportunities);
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to view opportunities. Please contact your administrator.',
                default: 'Failed to fetch opportunities'
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOpportunities();
    }, [tagsFilterText]);

    const getOpportunitiesByStage = (stageId) => {
        return opportunities.filter((opp) => opp.stage === stageId);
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

        // Find the opportunity being dragged
        const activeOpportunity = opportunities.find((opp) => opp.id === activeId);
        if (!activeOpportunity) {
            setActiveId(null);
            return;
        }

        // Determine the target stage
        let targetStage;
        if (STAGES.some((s) => s.value === overId)) {
            // Dropped on column
            targetStage = overId;
        } else {
            // Dropped on another opportunity
            const overOpportunity = opportunities.find((opp) => opp.id === overId);
            targetStage = overOpportunity?.stage;
        }

        // Update opportunity stage if it changed
        if (targetStage && activeOpportunity.stage !== targetStage) {
            // Optimistic update
            setOpportunities((prevOpps) =>
                prevOpps.map((opp) =>
                    opp.id === activeId ? { ...opp, stage: targetStage } : opp
                )
            );

            try {
                await api.put(`/opportunities/${activeId}`, { stage: targetStage });
                toast.success('Opportunity stage updated');
            } catch (error) {
                handleError(error, {
                    permission: 'You do not have permission to update opportunities.',
                    default: 'Failed to update opportunity stage'
                });
                // Revert on error
                setOpportunities((prevOpps) =>
                    prevOpps.map((opp) =>
                        opp.id === activeId ? { ...opp, stage: activeOpportunity.stage } : opp
                    )
                );
            }
        }

        setActiveId(null);
    };

    const handleDragCancel = () => {
        setActiveId(null);
    };

    const activeOpportunity = activeId ? opportunities.find((opp) => opp.id === activeId) : null;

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
                            onClick={() => router.push('/opportunities')}
                        >
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            List View
                        </Button>
                        <div>
                            <h1 className="text-3xl font-bold">Opportunity Pipeline</h1>
                            <p className="text-gray-600 mt-1">Drag and drop to update opportunity stage</p>
                        </div>
                    </div>
                </div>
                <Button onClick={() => router.push('/opportunities/new')}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Opportunity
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
                    {STAGES.map((stage) => (
                        <KanbanColumn
                            key={stage.value}
                            stage={stage}
                            opportunities={getOpportunitiesByStage(stage.value)}
                        />
                    ))}
                </div>

                <DragOverlay>
                    {activeOpportunity ? (
                        <div className="bg-white p-4 rounded-lg border-2 border-blue-500 shadow-lg rotate-3">
                            <h3 className="font-semibold text-sm">
                                {activeOpportunity.name}
                            </h3>
                            {activeOpportunity.company && (
                                <p className="text-xs text-gray-600 mt-1">{activeOpportunity.company}</p>
                            )}
                        </div>
                    ) : null}
                </DragOverlay>
            </DndContext>
        </div>
    );
};

export default OpportunityKanbanPage;
