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
import { ArrowLeft, Edit, Trash2, Plus, MinusCircle } from 'lucide-react';
import { toast } from 'sonner';

export default function WarehousesPage() {
    const router = useRouter();
    const { user } = useAuth();
    const { handleError } = useApiErrorHandler();
    const { hasPermission, hasAnyPermission } = usePermissions();
    const [warehouses, setWarehouses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [form, setForm] = useState({ name: '', code: '', addressEntries: [{ key: '', value: '' }], isActive: true });
    const [editingId, setEditingId] = useState(null);
    const [hasWarehousesPermission, setHasWarehousesPermission] = useState(true);

    useEffect(() => {
        const canAccess = hasAnyPermission('warehouses');
        setHasWarehousesPermission(canAccess);
        if (!canAccess) {
            toast.error('You do not have permission to view warehouses. Please contact your administrator.');
        }
    }, [user, hasAnyPermission]);

    const reduceAddressEntries = (entries) => {
        return entries.reduce((acc, item) => {
            const key = item.key.trim();
            if (key) acc[key] = item.value.trim();
            return acc;
        }, {});
    };

    const addressToEntries = (address) => {
        if (!address || typeof address !== 'object') return [{ key: '', value: '' }];
        const keys = Object.keys(address);
        if (keys.length === 0) return [{ key: '', value: '' }];
        return keys.map((k) => ({ key: k, value: address[k] ?? '' }));
    };

    useEffect(() => {
        if (hasWarehousesPermission) {
            fetchWarehouses();
        }
    }, [hasWarehousesPermission]);

    const fetchWarehouses = async () => {
        try {
            setLoading(true);
            const res = await api.get('/warehouses');
            setWarehouses(res?.data || []);
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to view warehouses. Please contact your administrator.',
                default: 'Failed to fetch warehouses'
            });
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.name || !form.code) {
            toast.error('Name and code are required');
            return;
        }

        try {
            if (editingId) {
                await api.put(`/warehouses/${editingId}`, {
                    name: form.name,
                    code: form.code,
                    address: Object.keys(reduceAddressEntries(form.addressEntries)).length ? reduceAddressEntries(form.addressEntries) : null,
                    isActive: form.isActive
                });
                toast.success('Warehouse updated');
            } else {
                await api.post('/warehouses', {
                    name: form.name,
                    code: form.code,
                    address: Object.keys(reduceAddressEntries(form.addressEntries)).length ? reduceAddressEntries(form.addressEntries) : null,
                    isActive: form.isActive
                });
                toast.success('Warehouse created');
            }
            setForm({ name: '', code: '', addressEntries: [{ key: '', value: '' }], isActive: true });
            setEditingId(null);
            fetchWarehouses();
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to save warehouses.',
                default: 'Failed to save warehouse'
            });
        }
    };

    const handleEdit = (warehouse) => {
        setEditingId(warehouse.id);
        setForm({
            name: warehouse.name || '',
            code: warehouse.code || '',
            addressEntries: addressToEntries(warehouse.address),
            isActive: warehouse.isActive
        });
    };

    const handleDeactivate = async (id) => {
        try {
            await api.delete(`/warehouses/${id}`);
            toast.success('Warehouse deactivated');
            fetchWarehouses();
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to delete warehouses.',
                default: 'Failed to deactivate warehouse'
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
                    <h1 className="text-3xl font-bold">Warehouses</h1>
                </div>
                <Button variant="outline" onClick={() => router.push('/products')}>
                    Products
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>{editingId ? 'Edit Warehouse' : 'Add Warehouse'}</CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Name *</Label>
                                <Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
                            </div>
                            <div className="space-y-2">
                                <Label>Code *</Label>
                                <Input value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label>Address</Label>
                            <div className="space-y-2">
                                {form.addressEntries.map((entry, idx) => (
                                    <div key={idx} className="grid grid-cols-1 md:grid-cols-6 gap-2 items-center">
                                        <Input
                                            placeholder="Key (e.g. line1)"
                                            value={entry.key}
                                            onChange={(e) => {
                                                const next = [...form.addressEntries];
                                                next[idx] = { ...next[idx], key: e.target.value };
                                                setForm((p) => ({ ...p, addressEntries: next }));
                                            }}
                                            className="md:col-span-2"
                                        />
                                        <Input
                                            placeholder="Value"
                                            value={entry.value}
                                            onChange={(e) => {
                                                const next = [...form.addressEntries];
                                                next[idx] = { ...next[idx], value: e.target.value };
                                                setForm((p) => ({ ...p, addressEntries: next }));
                                            }}
                                            className="md:col-span-3"
                                        />
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => {
                                                const next = form.addressEntries.filter((_, i) => i !== idx);
                                                setForm((p) => ({ ...p, addressEntries: next.length ? next : [{ key: '', value: '' }] }));
                                            }}
                                            aria-label="Remove field"
                                        >
                                            <MinusCircle className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))}
                                <div>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setForm((p) => ({ ...p, addressEntries: [...p.addressEntries, { key: '', value: '' }] }))}
                                    >
                                        <Plus className="h-4 w-4 mr-2" /> Add Field
                                    </Button>
                                </div>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label>Status</Label>
                            <label className="flex items-center space-x-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={form.isActive}
                                    onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                                />
                                <span>Active</span>
                            </label>
                        </div>
                        <div className="flex gap-3">
                            <Button
                                type="submit"
                                className="bg-blue-600 hover:bg-blue-700"
                                disabled={editingId ? !hasPermission('warehouses', 'update') : !hasPermission('warehouses', 'create')}
                            >
                                {editingId ? 'Save Changes' : 'Add Warehouse'}
                            </Button>
                            {editingId && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => {
                                        setEditingId(null);
                                        setForm({ name: '', code: '', addressEntries: [{ key: '', value: '' }], isActive: true });
                                    }}
                                >
                                    Cancel
                                </Button>
                            )}
                        </div>
                    </form>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Warehouse List</CardTitle>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="flex justify-center items-center h-40">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                        </div>
                    ) : warehouses.length === 0 ? (
                        <div className="text-center text-gray-600">No warehouses found</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b">
                                        <th className="text-left p-4 font-semibold">Name</th>
                                        <th className="text-left p-4 font-semibold">Code</th>
                                        <th className="text-left p-4 font-semibold">Status</th>
                                        <th className="text-left p-4 font-semibold">Stocks</th>
                                        <th className="text-left p-4 font-semibold">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {warehouses.map((w) => (
                                        <tr key={w.id} className="border-b hover:bg-muted/50">
                                            <td className="p-4 font-medium">{w.name}</td>
                                            <td className="p-4 text-sm">{w.code}</td>
                                            <td className="p-4">
                                                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${w.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-700'}`}>
                                                    {w.isActive ? 'Active' : 'Inactive'}
                                                </span>
                                            </td>
                                            <td className="p-4 text-sm">{w._count?.stocks || 0}</td>
                                            <td className="p-4">
                                                <div className="flex gap-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleEdit(w)}
                                                        disabled={!hasPermission('warehouses', 'update')}
                                                        title={!hasPermission('warehouses', 'update') ? 'No permission' : 'Edit'}
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleDeactivate(w.id)}
                                                        className="text-red-600"
                                                        disabled={!hasPermission('warehouses', 'delete')}
                                                        title={!hasPermission('warehouses', 'delete') ? 'No permission' : 'Deactivate'}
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
