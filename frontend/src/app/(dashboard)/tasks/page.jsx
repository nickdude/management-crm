"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import { usePermissions } from '@/hooks/usePermissions';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Plus, Search, LayoutGrid, Eye, Edit, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

const statusLabels = {
    TODO: 'Todo',
    IN_PROGRESS: 'In Progress',
    REVIEW: 'Review',
    BLOCKED: 'Blocked',
    DONE: 'Done',
};

const priorityBadges = {
    URGENT: 'bg-red-100 text-red-800',
    HIGH: 'bg-orange-100 text-orange-800',
    MEDIUM: 'bg-yellow-100 text-yellow-800',
    LOW: 'bg-green-100 text-green-800',
};

export default function TasksPage() {
    const router = useRouter();
    const { user } = useAuth();
    const { handleError } = useApiErrorHandler();
    const { hasPermission, hasAnyPermission } = usePermissions();
    const [tasks, setTasks] = useState([]);
    const [staff, setStaff] = useState([]);
    const [loading, setLoading] = useState(false);
    const [hasTasksPermission, setHasTasksPermission] = useState(true);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [priorityFilter, setPriorityFilter] = useState('ALL');
    const [assignedFilter, setAssignedFilter] = useState('ALL');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [reassigningId, setReassigningId] = useState(null);

    // Check preference and redirect to kanban if needed
    useEffect(() => {
        if (user?.preferences?.tasksView === 'kanban') {
            router.push('/tasks/kanban');
        }
    }, [user, router]);

    // Check if user has any permission for tasks module
    useEffect(() => {
        if (user) {
            const hasPermission = hasAnyPermission('tasks');
            setHasTasksPermission(hasPermission);
            if (!hasPermission) {
                toast.error('You do not have permission to view tasks. Please contact your administrator.');
            }
        }
    }, [user, hasAnyPermission]);

    const fetchTasks = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams({
                page: page.toString(),
                limit: '10',
            });

            if (search) params.append('search', search);
            if (statusFilter !== 'ALL') params.append('status', statusFilter);
            if (priorityFilter !== 'ALL') params.append('priority', priorityFilter);
            if (assignedFilter !== 'ALL') params.append('assignedToId', assignedFilter);

            const response = await api.get(`/tasks?${params.toString()}`);
            const payload = response.data || response;
            setTasks(payload.tasks || payload.data?.tasks || []);
            setTotalPages(payload.pagination?.pages || 1);
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to view tasks. Please contact your administrator.',
                default: 'Failed to fetch tasks'
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (hasTasksPermission) {
            fetchTasks();
            fetchStaff();
        }
    }, [page, statusFilter, priorityFilter, assignedFilter, search, hasTasksPermission]);

    const fetchStaff = async () => {
        try {
            const response = await api.get('/organization/staff-for-assignment');
            setStaff(response.data?.staff || response.staff || []);
        } catch (error) {
            // Silently fail for staff fetch - not critical
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        setPage(1);
    };

    const handleReassign = async (taskId, newAssignedToId) => {
        try {
            setReassigningId(taskId);
            await api.put(`/tasks/${taskId}`, {
                assignedToId: newAssignedToId || null
            });
            toast.success('Task reassigned successfully');
            // Update the task in place
            setTasks(tasks.map(task => {
                if (task.id === taskId) {
                    const assignedStaff = staff.find(s => s.id === newAssignedToId);
                    return {
                        ...task,
                        assignedToId: newAssignedToId || null,
                        assignedTo: assignedStaff || null
                    };
                }
                return task;
            }));
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to reassign tasks.',
                default: 'Failed to reassign task'
            });
        } finally {
            setReassigningId(null);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Are you sure you want to delete this task?')) return;

        try {
            await api.delete(`/tasks/${id}`);
            toast.success('Task deleted successfully');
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
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold">Tasks</h1>
                    <p className="text-gray-600 mt-1">Manage your tasks</p>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        onClick={() => router.push('/tasks/kanban')}
                        disabled={!hasTasksPermission}
                    >
                        <LayoutGrid className="h-4 w-4 mr-2" />
                        Kanban View
                    </Button>
                    <Button
                        onClick={() => router.push('/tasks/new')}
                        disabled={!hasPermission('tasks', 'create')}
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Task
                    </Button>
                </div>
            </div>
            {!hasTasksPermission ? (
                <Card>
                    <CardContent className="pt-6">
                        <div className="text-center py-12">
                            <p className="text-lg text-gray-600">You do not have permission to view tasks.</p>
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
                                                placeholder="Search tasks..."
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
                                                <SelectItem value="TODO">Todo</SelectItem>
                                                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                                                <SelectItem value="REVIEW">Review</SelectItem>
                                                <SelectItem value="BLOCKED">Blocked</SelectItem>
                                                <SelectItem value="DONE">Done</SelectItem>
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
                                                <SelectItem value="ALL">All Priority</SelectItem>
                                                <SelectItem value="URGENT">Urgent</SelectItem>
                                                <SelectItem value="HIGH">High</SelectItem>
                                                <SelectItem value="MEDIUM">Medium</SelectItem>
                                                <SelectItem value="LOW">Low</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-1">
                                        <Label htmlFor="assignee" className="text-sm font-medium">Assignee</Label>
                                        <Select value={assignedFilter} onValueChange={setAssignedFilter}>
                                            <SelectTrigger id="assignee" className="h-10 w-full">
                                                <SelectValue placeholder="All" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="ALL">All</SelectItem>
                                                {staff.map((s) => (
                                                    <SelectItem key={s.id} value={s.id}>
                                                        {s.firstName} {s.lastName}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                            </form>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Tasks List</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {loading ? (
                                <div className="flex justify-center items-center h-40">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead>
                                            <tr className="border-b">
                                                <th className="p-4 text-left font-semibold">Title</th>
                                                <th className="p-4 text-left font-semibold">Assignee</th>
                                                <th className="p-4 text-left font-semibold">Status</th>
                                                <th className="p-4 text-left font-semibold">Priority</th>
                                                <th className="p-4 text-left font-semibold">Due Date</th>
                                                <th className="p-4 text-left font-semibold">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {tasks.length === 0 ? (
                                                <tr>
                                                    <td colSpan={6} className="p-8 text-center text-muted-foreground">
                                                        No tasks found
                                                    </td>
                                                </tr>
                                            ) : (
                                                tasks.map((task) => (
                                                    <tr key={task.id} className="border-b hover:bg-muted/50">
                                                        <td className="p-4">
                                                            <div className="font-medium">{task.title}</div>
                                                            {task.description && (
                                                                <div className="text-sm text-muted-foreground line-clamp-1">
                                                                    {task.description}
                                                                </div>
                                                            )}
                                                        </td>
                                                        <td className="p-4 text-sm">
                                                            <Select
                                                                value={task.assignedToId || 'unassigned'}
                                                                onValueChange={(value) => handleReassign(task.id, value === 'unassigned' ? '' : value)}
                                                                disabled={reassigningId === task.id || !hasPermission('tasks', 'update')}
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
                                                        <td className="p-4">
                                                            <Badge variant="outline">
                                                                {statusLabels[task.status] || task.status}
                                                            </Badge>
                                                        </td>
                                                        <td className="p-4">
                                                            <Badge className={priorityBadges[task.priority] || ''}>
                                                                {task.priority}
                                                            </Badge>
                                                        </td>
                                                        <td className="p-4 text-sm">
                                                            {task.dueDate
                                                                ? new Date(task.dueDate).toLocaleDateString()
                                                                : '-'}
                                                        </td>
                                                        <td className="p-4">
                                                            <div className="flex gap-2">
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    onClick={() => router.push(`/tasks/${task.id}`)}
                                                                    disabled={!hasPermission('tasks', 'read')}
                                                                    title={!hasPermission('tasks', 'read') ? 'No permission' : 'View task'}
                                                                >
                                                                    <Eye className="h-4 w-4" />
                                                                </Button>
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    onClick={() => router.push(`/tasks/${task.id}/edit`)}
                                                                    disabled={!hasPermission('tasks', 'update')}
                                                                    title={!hasPermission('tasks', 'update') ? 'No permission' : 'Edit task'}
                                                                >
                                                                    <Edit className="h-4 w-4" />
                                                                </Button>
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    onClick={() => handleDelete(task.id)}
                                                                    disabled={!hasPermission('tasks', 'delete')}
                                                                    title={!hasPermission('tasks', 'delete') ? 'No permission' : 'Delete task'}
                                                                >
                                                                    <Trash2 className="h-4 w-4 text-red-600" />
                                                                </Button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <div className="flex justify-center items-center gap-2 mt-6">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                                        disabled={page === 1}
                                    >
                                        Previous
                                    </Button>
                                    <span className="text-sm text-muted-foreground">
                                        Page {page} of {totalPages}
                                    </span>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                        disabled={page === totalPages}
                                    >
                                        Next
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </>
            )}
        </div>
    );
}
