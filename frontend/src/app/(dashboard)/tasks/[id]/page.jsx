'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import api from '@/lib/api';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Edit, Trash2, User, Calendar, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

const statusColors = {
    TODO: 'bg-gray-100 text-gray-800',
    IN_PROGRESS: 'bg-blue-100 text-blue-800',
    REVIEW: 'bg-purple-100 text-purple-800',
    BLOCKED: 'bg-red-100 text-red-800',
    DONE: 'bg-green-100 text-green-800',
};

const priorityColors = {
    URGENT: 'bg-red-100 text-red-800',
    HIGH: 'bg-orange-100 text-orange-800',
    MEDIUM: 'bg-yellow-100 text-yellow-800',
    LOW: 'bg-green-100 text-green-800',
};

const statusLabels = {
    TODO: 'Todo',
    IN_PROGRESS: 'In Progress',
    REVIEW: 'Review',
    BLOCKED: 'Blocked',
    DONE: 'Done',
};

const priorityLabels = {
    URGENT: 'Urgent',
    HIGH: 'High',
    MEDIUM: 'Medium',
    LOW: 'Low',
};

export default function TaskDetailPage() {
    const router = useRouter();
    const params = useParams();
    const taskId = params.id;
    const { handleError } = useApiErrorHandler();

    const [task, setTask] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchTask();
    }, [taskId]);

    const fetchTask = async () => {
        try {
            setLoading(true);
            const response = await api.get(`/tasks/${taskId}`);
            const payload = response.data || response;
            const taskData = payload.task || payload?.data?.task || payload?.data;
            setTask(taskData);
        } catch (error) {
            handleError(error, 'Failed to fetch task details');
            router.push('/tasks');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!confirm('Are you sure you want to delete this task?')) return;

        try {
            await api.delete(`/tasks/${taskId}`);
            toast.success('Task deleted successfully');
            router.push('/tasks');
        } catch (error) {
            handleError(error, 'Failed to delete task');
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            </div>
        );
    }

    if (!task) {
        return (
            <div className="text-center py-12">
                <p className="text-gray-500">Task not found</p>
                <Button className="mt-4" onClick={() => router.push('/tasks')}>
                    Back to Tasks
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
                    <h1 className="text-3xl font-bold">{task.title}</h1>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        onClick={() => router.push(`/tasks/${taskId}/edit`)}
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

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Main Details */}
                <div className="md:col-span-2 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Task Details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center gap-4">
                                <div>
                                    <p className="text-sm text-muted-foreground">Status</p>
                                    <Badge className={statusColors[task.status]}>
                                        {statusLabels[task.status]}
                                    </Badge>
                                </div>
                                <div>
                                    <p className="text-sm text-muted-foreground">Priority</p>
                                    <Badge className={priorityColors[task.priority]}>
                                        {priorityLabels[task.priority]}
                                    </Badge>
                                </div>
                            </div>

                            {task.description && (
                                <div>
                                    <p className="text-sm text-muted-foreground mb-2">Description</p>
                                    <p className="text-sm whitespace-pre-wrap">{typeof task.description === 'object' ? task.description?.text : task.description}</p>
                                </div>
                            )}

                            {task.tags && task.tags.length > 0 && (
                                <div>
                                    <p className="text-sm text-muted-foreground mb-2">Tags</p>
                                    <div className="flex flex-wrap gap-2">
                                        {task.tags.map((tag, idx) => (
                                            <Badge key={idx} variant="outline">
                                                {tag}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Activity Timeline</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {task.activities && task.activities.length > 0 ? (
                                <div className="space-y-4">
                                    {task.activities.map((activity) => (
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

                {/* Sidebar */}
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Assignment</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center gap-2">
                                <User className="h-4 w-4 text-muted-foreground" />
                                <div>
                                    <p className="text-sm text-muted-foreground">Assigned To</p>
                                    <p className="text-sm font-medium">
                                        {task.assignedTo
                                            ? `${task.assignedTo.firstName} ${task.assignedTo.lastName}`
                                            : 'Unassigned'}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <User className="h-4 w-4 text-muted-foreground" />
                                <div>
                                    <p className="text-sm text-muted-foreground">Created By</p>
                                    <p className="text-sm font-medium">
                                        {task.createdBy
                                            ? `${task.createdBy.firstName} ${task.createdBy.lastName}`
                                            : 'Unknown'}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Timeline</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {task.dueDate && (
                                <div className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4 text-muted-foreground" />
                                    <div>
                                        <p className="text-sm text-muted-foreground">Due Date</p>
                                        <p className="text-sm font-medium">
                                            {new Date(task.dueDate).toLocaleDateString()}
                                        </p>
                                    </div>
                                </div>
                            )}

                            <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-muted-foreground" />
                                <div>
                                    <p className="text-sm text-muted-foreground">Created</p>
                                    <p className="text-sm font-medium">
                                        {new Date(task.createdAt).toLocaleDateString()}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-muted-foreground" />
                                <div>
                                    <p className="text-sm text-muted-foreground">Last Updated</p>
                                    <p className="text-sm font-medium">
                                        {new Date(task.updatedAt).toLocaleDateString()}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
