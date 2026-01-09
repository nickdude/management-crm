"use client";

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Trash2, ArrowLeft, Plus, Eye, Edit } from 'lucide-react';
import { toast } from 'sonner';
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

const statusColumns = [
    { value: 'TODO', label: 'Todo' },
    { value: 'IN_PROGRESS', label: 'In Progress' },
    { value: 'REVIEW', label: 'Review' },
    { value: 'BLOCKED', label: 'Blocked' },
    { value: 'DONE', label: 'Done' },
];

const priorityBadges = {
    URGENT: 'bg-red-100 text-red-800',
    HIGH: 'bg-orange-100 text-orange-800',
    MEDIUM: 'bg-yellow-100 text-yellow-800',
    LOW: 'bg-green-100 text-green-800',
};

function TaskCard({ task, router, onDelete }) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: task.id });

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
                    <h3 className="font-semibold text-sm">{task.title}</h3>
                    <Badge className={priorityBadges[task.priority] || 'bg-gray-100 text-gray-800'} variant="secondary">
                        {task.priority}
                    </Badge>
                </div>

                {task.description && (
                    <p className="text-xs text-gray-600 line-clamp-2 cursor-move">{task.description}</p>
                )}

                {task.assignedTo && (
                    <p className="text-xs text-gray-600 cursor-move">
                        Assigned to {task.assignedTo.firstName} {task.assignedTo.lastName}
                    </p>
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
                        if (!task?.id) return;
                        router.push(`/tasks/${task.id}`);
                    }}
                >
                    <Eye className="h-3 w-3" />
                    View
                </button>
                <button
                    type="button"
                    className="flex-1 h-8 px-2 py-1 text-sm rounded-md hover:bg-gray-100 transition-colors flex items-center justify-center gap-1"
                    onClick={() => {
                        if (!task?.id) return;
                        router.push(`/tasks/${task.id}/edit`);
                    }}
                >
                    <Edit className="h-3 w-3" />
                    Edit
                </button>
                <button
                    type="button"
                    className="h-8 px-2 py-1 text-sm rounded-md hover:bg-red-50 text-red-600 transition-colors flex items-center justify-center gap-1"
                    onClick={() => onDelete(task.id)}
                >
                    <Trash2 className="h-3 w-3" />
                </button>
            </div>
        </div>
    );
}

function KanbanColumn({ status, tasks, router, onDelete }) {
    const { setNodeRef } = useSortable({
        id: status.value,
        data: { type: 'column' },
    });

    return (
        <div className="flex-1 min-w-[280px]">
            <Card className="h-full bg-gray-50 border-gray-200">
                <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-base font-semibold">{status.label}</CardTitle>
                        <Badge variant="secondary" className="bg-white">
                            {tasks.length}
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent>
                    <div ref={setNodeRef} className="space-y-3 min-h-[400px]">
                        <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
                            {tasks.map((task) => (
                                <TaskCard
                                    key={task.id}
                                    task={task}
                                    router={router}
                                    onDelete={onDelete}
                                />
                            ))}
                        </SortableContext>
                        {tasks.length === 0 && (
                            <div className="text-sm text-muted-foreground text-center py-8">No tasks</div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

export default function TasksKanbanPage() {
    const router = useRouter();
    const { user } = useAuth();
    const { handleError } = useApiErrorHandler();
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(false);
    const [activeId, setActiveId] = useState(null);

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor)
    );

    const fetchTasks = async () => {
        try {
            setLoading(true);
            const res = await api.get('/tasks');
            const payload = res?.data || res;
            setTasks(payload.tasks || payload.data?.tasks || []);
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to view tasks. Please contact your administrator.',
                default: 'Failed to load tasks'
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTasks();
    }, []);

    const grouped = useMemo(() => {
        return statusColumns.reduce((acc, col) => {
            acc[col.value] = tasks.filter((t) => t.status === col.value);
            return acc;
        }, {});
    }, [tasks]);

    const handleDragStart = (event) => {
        setActiveId(event.active.id);
    };

    const handleDragEnd = async (event) => {
        const { active, over } = event;
        setActiveId(null);

        if (!over) return;

        const activeTask = tasks.find((t) => t.id === active.id);
        if (!activeTask) return;

        // Determine target status - either dropped on column or on another task
        let targetStatus;
        if (statusColumns.some((s) => s.value === over.id)) {
            // Dropped on column
            targetStatus = over.id;
        } else {
            // Dropped on another task
            const overTask = tasks.find((t) => t.id === over.id);
            targetStatus = overTask?.status;
        }

        if (!targetStatus || activeTask.status === targetStatus) return;

        // Optimistically update UI
        setTasks((prevTasks) =>
            prevTasks.map((task) =>
                task.id === activeTask.id ? { ...task, status: targetStatus } : task
            )
        );

        // Update on server
        try {
            await api.put(`/tasks/${activeTask.id}`, { status: targetStatus });
            toast.success('Task status updated');
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to update tasks.',
                default: 'Failed to update task'
            });
            // Revert on error
            fetchTasks();
        }
    };

    const handleDragCancel = () => {
        setActiveId(null);
    };

    const deleteTask = async (id) => {
        if (!confirm('Delete this task?')) return;
        try {
            await api.delete(`/tasks/${id}`);
            fetchTasks();
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to delete tasks.',
                default: 'Failed to delete task'
            });
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Task Pipeline</h1>
                    <p className="text-gray-600 mt-1">Drag and drop to update task status</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => router.push('/tasks')}>
                        <ArrowLeft className="h-4 w-4 mr-2" /> List View
                    </Button>
                    <Button onClick={() => router.push('/tasks/new')}>
                        <Plus className="h-4 w-4 mr-2" /> Add Task
                    </Button>
                </div>
            </div>

            <DndContext
                sensors={sensors}
                collisionDetection={closestCorners}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onDragCancel={handleDragCancel}
            >
                <div className="flex gap-4 overflow-x-auto pb-4">
                    {statusColumns.map((col) => (
                        <KanbanColumn
                            key={col.value}
                            status={col}
                            tasks={grouped[col.value] || []}
                            router={router}
                            onDelete={deleteTask}
                        />
                    ))}
                </div>
                <DragOverlay>
                    {activeId ? (
                        <div className="bg-white p-4 rounded-lg border-2 border-primary shadow-lg opacity-90">
                            <p className="font-semibold text-sm">
                                {tasks.find((t) => t.id === activeId)?.title}
                            </p>
                        </div>
                    ) : null}
                </DragOverlay>
            </DndContext>
        </div>
    );
}
