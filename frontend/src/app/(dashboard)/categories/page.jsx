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
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Edit, Trash2, Plus } from 'lucide-react';
import { toast } from 'sonner';

export default function CategoriesPage() {
    const router = useRouter();
    const { user } = useAuth();
    const { handleError } = useApiErrorHandler();
    const { hasPermission, hasAnyPermission } = usePermissions();
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [form, setForm] = useState({ name: '', description: '' });
    const [editingId, setEditingId] = useState(null);
    const [hasCategoriesPermission, setHasCategoriesPermission] = useState(true);

    useEffect(() => {
        const canAccess = hasAnyPermission('categories');
        setHasCategoriesPermission(canAccess);
        if (!canAccess) {
            toast.error('You do not have permission to view categories. Please contact your administrator.');
        }
    }, [user, hasAnyPermission]);

    useEffect(() => {
        if (hasCategoriesPermission) {
            fetchCategories();
        }
    }, [hasCategoriesPermission]);

    const fetchCategories = async () => {
        try {
            setLoading(true);
            const res = await api.get('/categories');
            setCategories(res?.data || []);
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to view categories. Please contact your administrator.',
                default: 'Failed to fetch categories'
            });
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.name) {
            toast.error('Name is required');
            return;
        }
        try {
            if (editingId) {
                await api.put(`/categories/${editingId}`, { name: form.name, description: form.description || null });
                toast.success('Category updated');
            } else {
                await api.post('/categories', { name: form.name, description: form.description || null });
                toast.success('Category created');
            }
            setForm({ name: '', description: '' });
            setEditingId(null);
            fetchCategories();
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to save categories.',
                default: 'Failed to save category'
            });
        }
    };

    const handleEdit = (cat) => {
        setEditingId(cat.id);
        setForm({ name: cat.name || '', description: cat.description || '' });
    };

    const handleDelete = async (id) => {
        try {
            await api.delete(`/categories/${id}`);
            toast.success('Category deleted');
            fetchCategories();
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to delete categories.',
                default: 'Failed to delete category'
            });
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="sm" onClick={() => router.push('/products')}>
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back
                    </Button>
                    <h1 className="text-3xl font-bold">Categories</h1>
                </div>
                <Button variant="outline" onClick={() => router.push('/products')}>
                    Products
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>{editingId ? 'Edit Category' : 'Add Category'}</CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Name *</Label>
                                <Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
                            </div>
                            <div className="space-y-2">
                                <Label>Description</Label>
                                <Textarea
                                    value={form.description}
                                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                                    placeholder="Optional description"
                                    rows={2}
                                />
                            </div>
                        </div>
                        <div className="flex gap-3">
                            <Button
                                type="submit"
                                className="bg-blue-600 hover:bg-blue-700"
                                disabled={editingId ? !hasPermission('categories', 'update') : !hasPermission('categories', 'create')}
                            >
                                {editingId ? 'Save Changes' : 'Add Category'}
                            </Button>
                            {editingId && (
                                <Button type="button" variant="outline" onClick={() => { setEditingId(null); setForm({ name: '', description: '' }); }}>
                                    Cancel
                                </Button>
                            )}
                        </div>
                    </form>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Category List</CardTitle>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="flex justify-center items-center h-40">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                        </div>
                    ) : categories.length === 0 ? (
                        <div className="text-center text-gray-600">No categories found</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b">
                                        <th className="text-left p-4 font-semibold">Name</th>
                                        <th className="text-left p-4 font-semibold">Description</th>
                                        <th className="text-left p-4 font-semibold">Products</th>
                                        <th className="text-left p-4 font-semibold">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {categories.map((cat) => (
                                        <tr key={cat.id} className="border-b hover:bg-muted/50">
                                            <td className="p-4 font-medium">{cat.name}</td>
                                            <td className="p-4 text-sm text-gray-700">{cat.description || '-'}</td>
                                            <td className="p-4 text-sm">{cat._count?.products || 0}</td>
                                            <td className="p-4">
                                                <div className="flex gap-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleEdit(cat)}
                                                        disabled={!hasPermission('categories', 'update')}
                                                        title={!hasPermission('categories', 'update') ? 'No permission' : 'Edit'}
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleDelete(cat.id)}
                                                        className="text-red-600"
                                                        disabled={!hasPermission('categories', 'delete')}
                                                        title={!hasPermission('categories', 'delete') ? 'No permission' : 'Delete'}
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
