"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

const statusColumns = [
    { value: 'TODO', label: 'Todo' },
    { value: 'IN_PROGRESS', label: 'In Progress' },
    { value: 'REVIEW', label: 'Review' },
    { value: 'BLOCKED', label: 'Blocked' },
    { value: 'DONE', label: 'Done' },
];

export default function NewTaskPage() {
    const router = useRouter();
    const { handleError } = useApiErrorHandler();
    const [loading, setLoading] = useState(false);
    const [staff, setStaff] = useState([]);
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        status: 'TODO',
        priority: 'MEDIUM',
        dueDate: '',
        assignedToId: '',
        leadId: '',
        opportunityId: '',
        tagsText: '',
    });

    useEffect(() => {
        fetchStaff();
    }, []);

    const fetchStaff = async () => {
        try {
            const response = await api.get('/organization/staff-for-assignment');
            setStaff(response.data?.staff || response.staff || []);
        } catch (error) {
            // Silently fail for staff fetch - not critical
        }
    };

    const handleChange = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.title.trim()) {
            toast.error('Title is required');
            return;
        }

        try {
            setLoading(true);
            const payload = {
                title: formData.title.trim(),
                description: formData.description.trim() || null,
                status: formData.status,
                priority: formData.priority,
                dueDate: formData.dueDate || null,
                assignedToId: formData.assignedToId || null,
                leadId: formData.leadId || null,
                opportunityId: formData.opportunityId || null,
            };

            const tags = (formData.tagsText || '')
                .split(',')
                .map(t => t.trim())
                .filter(Boolean);
            if (tags.length) payload.tags = tags;

            await api.post('/tasks', payload);
            toast.success('Task created successfully');
            router.push('/tasks');
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to create tasks.',
                default: 'Failed to create task'
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="sm" onClick={() => router.push('/tasks')}>
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back
                </Button>
                <div>
                    <h1 className="text-3xl font-bold">Create Task</h1>
                    <p className="text-muted-foreground">Add a new task to your system</p>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Task Details</CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <Label htmlFor="title">Title *</Label>
                                <Input
                                    id="title"
                                    value={formData.title}
                                    onChange={(e) => handleChange('title', e.target.value)}
                                    placeholder="Task title"
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="assignedTo">Assign To</Label>
                                <Select
                                    value={formData.assignedToId || 'UNASSIGNED'}
                                    onValueChange={(v) => handleChange('assignedToId', v === 'UNASSIGNED' ? '' : v)}
                                >
                                    <SelectTrigger id="assignedTo">
                                        <SelectValue placeholder="Select assignee" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="UNASSIGNED">Unassigned</SelectItem>
                                        {staff.map((s) => (
                                            <SelectItem key={s.id} value={s.id}>
                                                {s.firstName} {s.lastName}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="status">Status</Label>
                                <Select
                                    value={formData.status}
                                    onValueChange={(v) => handleChange('status', v)}
                                >
                                    <SelectTrigger id="status">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {statusColumns.map((s) => (
                                            <SelectItem key={s.value} value={s.value}>
                                                {s.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="priority">Priority</Label>
                                <Select
                                    value={formData.priority}
                                    onValueChange={(v) => handleChange('priority', v)}
                                >
                                    <SelectTrigger id="priority">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="LOW">Low</SelectItem>
                                        <SelectItem value="MEDIUM">Medium</SelectItem>
                                        <SelectItem value="HIGH">High</SelectItem>
                                        <SelectItem value="URGENT">Urgent</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="dueDate">Due Date</Label>
                                <Input
                                    id="dueDate"
                                    type="date"
                                    value={formData.dueDate}
                                    onChange={(e) => handleChange('dueDate', e.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="tags">Tags (comma separated)</Label>
                                <Input
                                    id="tags"
                                    value={formData.tagsText}
                                    onChange={(e) => handleChange('tagsText', e.target.value)}
                                    placeholder="urgent, follow-up, important"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="description">Description</Label>
                            <Textarea
                                id="description"
                                value={formData.description}
                                onChange={(e) => handleChange('description', e.target.value)}
                                placeholder="Task description or notes..."
                                rows={5}
                            />
                        </div>

                        <div className="flex gap-3 justify-end">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => router.push('/tasks')}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={loading}>
                                {loading ? 'Creating...' : 'Create Task'}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
