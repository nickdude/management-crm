'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Pencil, Trash2, Plus, RefreshCw, MinusCircle, ChevronDown, Building2, Upload, Image } from 'lucide-react';
import { toast } from 'sonner';

export default function SettingsPage() {
    const { user, refetch: refetchUser } = useAuth();
    const [tenant, setTenant] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [savingTenant, setSavingTenant] = useState(false);
    const [tenantName, setTenantName] = useState('');
    const [tenantDomain, setTenantDomain] = useState('');
    const [viewPreferences, setViewPreferences] = useState({
        leadsView: 'list',
        opportunitiesView: 'list',
        tasksView: 'list'
    });
    const [savingPreferenceKey, setSavingPreferenceKey] = useState('');
    const [departments, setDepartments] = useState([]);
    const [designations, setDesignations] = useState([]);
    const [categories, setCategories] = useState([]);
    const [warehouses, setWarehouses] = useState([]);
    const [openSections, setOpenSections] = useState({
        departments: false,
        designations: false,
        categories: false,
        warehouses: false,
    });
    const [loading, setLoading] = useState(false);
    const [creatingDept, setCreatingDept] = useState(false);
    const [creatingDesg, setCreatingDesg] = useState(false);
    const [creatingCategory, setCreatingCategory] = useState(false);
    const [creatingWarehouse, setCreatingWarehouse] = useState(false);
    const [deptForm, setDeptForm] = useState({ name: '', description: '' });
    const [desgForm, setDesgForm] = useState({ name: '', description: '', departmentId: '' });
    const [categoryForm, setCategoryForm] = useState({ name: '', description: '' });
    const [warehouseForm, setWarehouseForm] = useState({ name: '', code: '', addressEntries: [{ key: '', value: '' }], isActive: true });
    const [editingDept, setEditingDept] = useState(null);
    const [editingDesg, setEditingDesg] = useState(null);
    const [editingCategory, setEditingCategory] = useState(null);
    const [editingWarehouse, setEditingWarehouse] = useState(null);
    const [editDeptForm, setEditDeptForm] = useState({ name: '', description: '' });
    const [editDesgForm, setEditDesgForm] = useState({ name: '', description: '', departmentId: '' });
    const [editCategoryForm, setEditCategoryForm] = useState({ name: '', description: '' });
    const [editWarehouseForm, setEditWarehouseForm] = useState({ name: '', code: '', addressEntries: [{ key: '', value: '' }], isActive: true });
    const [updatingDept, setUpdatingDept] = useState(false);
    const [updatingDesg, setUpdatingDesg] = useState(false);
    const [updatingCategory, setUpdatingCategory] = useState(false);
    const [updatingWarehouse, setUpdatingWarehouse] = useState(false);

    const fetchData = async () => {
        try {
            setLoading(true);
            const requests = [
                api.get('/tenant'),
                api.get('/organization/departments'),
                api.get('/organization/designations'),
                api.get('/categories'),
                api.get('/warehouses'),
            ];

            const results = await Promise.allSettled(requests);

            // Handle tenant
            if (results[0].status === 'fulfilled') {
                const tenantRes = results[0].value;
                const tenantData = tenantRes.data?.data?.tenant || tenantRes.data?.tenant;
                setTenant(tenantData);
                setTenantName(tenantData?.name || '');
                setTenantDomain(tenantData?.domain || '');
            }

            // Handle departments
            if (results[1].status === 'fulfilled') {
                const deptRes = results[1].value;
                setDepartments(deptRes.data?.departments || deptRes.departments || []);
            }

            // Handle designations
            if (results[2].status === 'fulfilled') {
                const desgRes = results[2].value;
                setDesignations(desgRes.data?.designations || desgRes.designations || []);
            }

            // Handle categories
            if (results[3].status === 'fulfilled') {
                const catRes = results[3].value;
                setCategories(catRes.data || []);
            }

            // Handle warehouses
            if (results[4].status === 'fulfilled') {
                const whRes = results[4].value;
                setWarehouses(whRes.data || []);
            }
        } catch (error) {
            // Silently handle errors - individual sections will show empty if they fail
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    useEffect(() => {
        if (user?.preferences) {
            setViewPreferences(user.preferences);
        }
    }, [user]);

    const handlePreferenceChange = async (key, value) => {
        const nextPrefs = { ...viewPreferences, [key]: value };
        setViewPreferences(nextPrefs);
        setSavingPreferenceKey(key);
        try {
            await api.put('/auth/preferences', { preferences: nextPrefs });
            await refetchUser();
            toast.success('Preference saved');
        } catch (error) {
            console.error('Save preferences error:', error);
            toast.error('Failed to save preference');
        } finally {
            setSavingPreferenceKey('');
        }
    };

    const handleLogoUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];
        if (!allowedTypes.includes(file.type)) {
            toast.error('Please upload a valid image file (JPG, PNG, GIF, WEBP, SVG)');
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            toast.error('Image size must be less than 2MB');
            return;
        }

        try {
            setUploading(true);
            const formData = new FormData();
            formData.append('logo', file);

            const res = await api.post('/tenant/logo', formData);

            const data = res?.data?.data || res?.data;
            setTenant(data.tenant);
            toast.success('Logo uploaded successfully');

            // Refetch to ensure UI is updated
            await fetchData();
            // Refresh user context to update sidebar logo
            await refetchUser();
        } catch (error) {
            console.error('Upload logo error:', error);
            toast.error(error.response?.data?.message || 'Failed to upload logo');
        } finally {
            setUploading(false);
        }
    };

    const handleDeleteLogo = async () => {
        if (!confirm('Are you sure you want to delete the logo?')) return;

        try {
            setUploading(true);
            const res = await api.delete('/tenant/logo');
            const data = res?.data?.data || res?.data;
            setTenant(data.tenant);
            toast.success('Logo deleted successfully');

            // Refetch to ensure UI is updated
            await fetchData();
            // Refresh user context to update sidebar logo
            await refetchUser();
        } catch (error) {
            console.error('Delete logo error:', error);
            toast.error('Failed to delete logo');
        } finally {
            setUploading(false);
        }
    };

    const handleSaveTenantSettings = async () => {
        try {
            setSavingTenant(true);
            const res = await api.put('/tenant', {
                name: tenantName,
                domain: tenantDomain || null,
            });
            const data = res?.data?.data || res?.data;
            setTenant(data.tenant);
            // Refresh auth context to update user.tenant everywhere
            await refetchUser();
            toast.success('Settings saved successfully');
        } catch (error) {
            console.error('Save settings error:', error);
            toast.error('Failed to save settings');
        } finally {
            setSavingTenant(false);
        }
    };

    const handleCreateDept = async (e) => {
        e.preventDefault();
        if (!deptForm.name.trim()) return;
        try {
            setCreatingDept(true);
            await api.post('/organization/departments', {
                name: deptForm.name.trim(),
                description: deptForm.description.trim() || undefined,
            });
            setDeptForm({ name: '', description: '' });
            await fetchData();
        } catch (error) {
            console.error('Failed to create department:', error);
        } finally {
            setCreatingDept(false);
        }
    };

    const toggleSection = (key) => {
        setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const handleCreateDesg = async (e) => {
        e.preventDefault();
        if (!desgForm.name.trim()) return;
        try {
            setCreatingDesg(true);
            await api.post('/organization/designations', {
                name: desgForm.name.trim(),
                description: desgForm.description.trim() || undefined,
                departmentId: desgForm.departmentId || undefined,
            });
            setDesgForm({ name: '', description: '', departmentId: '' });
            await fetchData();
        } catch (error) {
            console.error('Failed to create designation:', error);
        } finally {
            setCreatingDesg(false);
        }
    };

    const handleCreateCategory = async (e) => {
        e.preventDefault();
        if (!categoryForm.name.trim()) return;
        try {
            setCreatingCategory(true);
            await api.post('/categories', {
                name: categoryForm.name.trim(),
                description: categoryForm.description.trim() || undefined,
            });
            setCategoryForm({ name: '', description: '' });
            await fetchData();
        } catch (error) {
            console.error('Failed to create category:', error);
        } finally {
            setCreatingCategory(false);
        }
    };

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

    const handleCreateWarehouse = async (e) => {
        e.preventDefault();
        if (!warehouseForm.name.trim() || !warehouseForm.code.trim()) return;

        try {
            setCreatingWarehouse(true);
            await api.post('/warehouses', {
                name: warehouseForm.name.trim(),
                code: warehouseForm.code.trim(),
                address: Object.keys(reduceAddressEntries(warehouseForm.addressEntries)).length ? reduceAddressEntries(warehouseForm.addressEntries) : null,
                isActive: warehouseForm.isActive,
            });
            setWarehouseForm({ name: '', code: '', addressEntries: [{ key: '', value: '' }], isActive: true });
            await fetchData();
        } catch (error) {
            console.error('Failed to create warehouse:', error);
        } finally {
            setCreatingWarehouse(false);
        }
    };

    const handleUpdate = async (type, item) => {
        if (type === 'department') {
            setEditingDept(item.id);
            setEditDeptForm({ name: item.name, description: item.description || '' });
        } else if (type === 'designation') {
            setEditingDesg(item.id);
            setEditDesgForm({ name: item.name, description: item.description || '', departmentId: item.department?.id || '' });
        } else if (type === 'category') {
            setEditingCategory(item.id);
            setEditCategoryForm({ name: item.name, description: item.description || '' });
        } else if (type === 'warehouse') {
            setEditingWarehouse(item.id);
            setEditWarehouseForm({
                name: item.name || '',
                code: item.code || '',
                addressEntries: addressToEntries(item.address),
                isActive: item.isActive,
            });
        }
    };

    const handleSaveEditDept = async (e) => {
        e.preventDefault();
        if (!editDeptForm.name.trim()) return;
        try {
            setUpdatingDept(true);
            await api.put(`/organization/departments/${editingDept}`, {
                name: editDeptForm.name.trim(),
                description: editDeptForm.description.trim() || undefined,
            });
            setEditingDept(null);
            setEditDeptForm({ name: '', description: '' });
            await fetchData();
        } catch (error) {
            console.error('Failed to update department:', error);
        } finally {
            setUpdatingDept(false);
        }
    };

    const handleSaveEditDesg = async (e) => {
        e.preventDefault();
        if (!editDesgForm.name.trim()) return;
        try {
            setUpdatingDesg(true);
            await api.put(`/organization/designations/${editingDesg}`, {
                name: editDesgForm.name.trim(),
                description: editDesgForm.description.trim() || undefined,
                departmentId: editDesgForm.departmentId || undefined,
            });
            setEditingDesg(null);
            setEditDesgForm({ name: '', description: '', departmentId: '' });
            await fetchData();
        } catch (error) {
            console.error('Failed to update designation:', error);
        } finally {
            setUpdatingDesg(false);
        }
    };

    const handleSaveEditCategory = async (e) => {
        e.preventDefault();
        if (!editCategoryForm.name.trim()) return;
        try {
            setUpdatingCategory(true);
            await api.put(`/categories/${editingCategory}`, {
                name: editCategoryForm.name.trim(),
                description: editCategoryForm.description.trim() || undefined,
            });
            setEditingCategory(null);
            setEditCategoryForm({ name: '', description: '' });
            await fetchData();
        } catch (error) {
            console.error('Failed to update category:', error);
        } finally {
            setUpdatingCategory(false);
        }
    };

    const handleSaveEditWarehouse = async (e) => {
        e.preventDefault();
        if (!editWarehouseForm.name.trim() || !editWarehouseForm.code.trim()) return;

        try {
            setUpdatingWarehouse(true);
            await api.put(`/warehouses/${editingWarehouse}`, {
                name: editWarehouseForm.name.trim(),
                code: editWarehouseForm.code.trim(),
                address: Object.keys(reduceAddressEntries(editWarehouseForm.addressEntries)).length ? reduceAddressEntries(editWarehouseForm.addressEntries) : null,
                isActive: editWarehouseForm.isActive,
            });
            setEditingWarehouse(null);
            setEditWarehouseForm({ name: '', code: '', addressEntries: [{ key: '', value: '' }], isActive: true });
            await fetchData();
        } catch (error) {
            console.error('Failed to update warehouse:', error);
        } finally {
            setUpdatingWarehouse(false);
        }
    };

    const handleDelete = async (type, id) => {
        if (!confirm('Are you sure you want to delete this item?')) return;
        try {
            if (type === 'department') {
                await api.delete(`/organization/departments/${id}`);
            } else if (type === 'designation') {
                await api.delete(`/organization/designations/${id}`);
            } else if (type === 'category') {
                await api.delete(`/categories/${id}`);
            } else {
                await api.delete(`/warehouses/${id}`);
            }
            await fetchData();
        } catch (error) {
            console.error('Failed to delete record:', error);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Settings</h1>
                    <p className="text-muted-foreground">Manage organization structure and inventory setup from one place.</p>
                </div>
                <Button variant="outline" onClick={fetchData} disabled={loading}>
                    <RefreshCw className="h-4 w-4 mr-2" /> Refresh
                </Button>
            </div>

            {/* Organization Logo and Details */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Logo Card */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Image className="h-5 w-5" />
                            Organization Logo
                        </CardTitle>
                        <CardDescription>
                            Upload your organization logo (Max 2MB)
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-start gap-4">
                            <div className="flex-shrink-0">
                                <div className="w-24 h-24 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center bg-gray-50 overflow-hidden">
                                    {tenant?.logo ? (
                                        <img
                                            key={tenant.logo}
                                            src={tenant.logo.startsWith('http') ? tenant.logo : `${(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001').replace('/api/v1', '')}${tenant.logo}`}
                                            alt="Organization Logo"
                                            className="w-full h-full object-contain"
                                            onError={(e) => {
                                                e.target.style.display = 'none';
                                            }}
                                        />
                                    ) : (
                                        <Building2 className="h-10 w-10 text-gray-400" />
                                    )}
                                </div>
                            </div>
                            <div className="flex-1 space-y-2">
                                <Label htmlFor="logo-upload" className="cursor-pointer">
                                    <div className="inline-flex items-center gap-2 px-3 py-2 bg-primary text-white rounded-md hover:bg-primary/90 transition-colors text-sm">
                                        <Upload className="h-4 w-4" />
                                        {uploading ? 'Uploading...' : 'Upload Logo'}
                                    </div>
                                </Label>
                                <Input
                                    id="logo-upload"
                                    type="file"
                                    accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,image/svg+xml"
                                    onChange={handleLogoUpload}
                                    disabled={uploading}
                                    className="hidden"
                                />
                                {tenant?.logo && (
                                    <Button
                                        variant="destructive"
                                        size="sm"
                                        onClick={handleDeleteLogo}
                                        disabled={uploading}
                                    >
                                        <Trash2 className="h-3 w-3 mr-1" />
                                        Delete
                                    </Button>
                                )}
                                <p className="text-xs text-gray-500">JPG, PNG, GIF, WEBP, or SVG</p>
                            </div>
                        </div>

                        <Separator />

                        <div className="space-y-3">
                            <div>
                                <h3 className="text-lg font-semibold">Default View Preferences</h3>
                                <p className="text-sm text-muted-foreground">Changes save automatically when you choose a view.</p>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="leads-view">Leads View</Label>
                                    <Select
                                        value={viewPreferences.leadsView}
                                        onValueChange={(value) => handlePreferenceChange('leadsView', value)}
                                    >
                                        <SelectTrigger id="leads-view">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="list">List View</SelectItem>
                                            <SelectItem value="kanban">Kanban View</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    {savingPreferenceKey === 'leadsView' && (
                                        <p className="text-xs text-muted-foreground">Saving...</p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="opportunities-view">Opportunities View</Label>
                                    <Select
                                        value={viewPreferences.opportunitiesView}
                                        onValueChange={(value) => handlePreferenceChange('opportunitiesView', value)}
                                    >
                                        <SelectTrigger id="opportunities-view">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="list">List View</SelectItem>
                                            <SelectItem value="kanban">Kanban View</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    {savingPreferenceKey === 'opportunitiesView' && (
                                        <p className="text-xs text-muted-foreground">Saving...</p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="tasks-view">Tasks View</Label>
                                    <Select
                                        value={viewPreferences.tasksView}
                                        onValueChange={(value) => handlePreferenceChange('tasksView', value)}
                                    >
                                        <SelectTrigger id="tasks-view">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="list">List View</SelectItem>
                                            <SelectItem value="kanban">Kanban View</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    {savingPreferenceKey === 'tasksView' && (
                                        <p className="text-xs text-muted-foreground">Saving...</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Organization Details Card */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Building2 className="h-5 w-5" />
                            Organization Details
                        </CardTitle>
                        <CardDescription>
                            Update your organization information
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="org-name">Organization Name</Label>
                            <Input
                                id="org-name"
                                value={tenantName}
                                onChange={(e) => setTenantName(e.target.value)}
                                placeholder="Enter organization name"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="org-domain">Domain (Optional)</Label>
                            <Input
                                id="org-domain"
                                value={tenantDomain}
                                onChange={(e) => setTenantDomain(e.target.value)}
                                placeholder="example.com"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Subscription Plan</Label>
                            <div className="flex items-center gap-2">
                                <span className="px-3 py-1 bg-primary/10 text-primary rounded-md text-sm font-medium">
                                    {tenant?.subscriptionPlan?.name || tenant?.plan || 'Free'}
                                </span>
                                {tenant?.subscriptionStatus && (
                                    <span className={`px-3 py-1 rounded-md text-sm font-medium ${tenant.subscriptionStatus === 'ACTIVE'
                                        ? 'bg-green-100 text-green-800'
                                        : tenant.subscriptionStatus === 'TRIAL'
                                            ? 'bg-blue-100 text-blue-800'
                                            : 'bg-red-100 text-red-800'
                                        }`}>
                                        {tenant.subscriptionStatus}
                                    </span>
                                )}
                            </div>
                        </div>
                        <Button onClick={handleSaveTenantSettings} disabled={savingTenant}>
                            {savingTenant ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </CardContent>
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="h-full">
                    <CardHeader onClick={() => toggleSection('departments')} className="cursor-pointer flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Departments</CardTitle>
                            <CardDescription>Create and manage departments.</CardDescription>
                        </div>
                        <ChevronDown className={`h-5 w-5 transition-transform ${openSections.departments ? 'rotate-180' : ''}`} />
                    </CardHeader>
                    {openSections.departments && (
                        <CardContent className="space-y-4">
                            <form className="grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={handleCreateDept}>
                                <div className="space-y-1">
                                    <Label htmlFor="dept-name">Name</Label>
                                    <Input
                                        id="dept-name"
                                        value={deptForm.name}
                                        onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                                        placeholder="e.g. Sales"
                                        required
                                    />
                                </div>
                                <div className="space-y-1 md:col-span-2">
                                    <Label htmlFor="dept-desc">Description</Label>
                                    <Input
                                        id="dept-desc"
                                        value={deptForm.description}
                                        onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
                                        placeholder="Optional description"
                                    />
                                </div>
                                <div className="md:col-span-2 flex justify-end">
                                    <Button type="submit" disabled={creatingDept}>
                                        <Plus className="h-4 w-4 mr-2" /> Add Department
                                    </Button>
                                </div>
                            </form>

                            <Separator />

                            {editingDept && (
                                <div className="bg-blue-50 border border-blue-200 rounded p-4">
                                    <h3 className="font-semibold mb-3">Edit Department</h3>
                                    <form onSubmit={handleSaveEditDept} className="grid grid-cols-1 gap-3">
                                        <div className="space-y-1">
                                            <Label htmlFor="edit-dept-name">Name</Label>
                                            <Input
                                                id="edit-dept-name"
                                                value={editDeptForm.name}
                                                onChange={(e) => setEditDeptForm({ ...editDeptForm, name: e.target.value })}
                                                required
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label htmlFor="edit-dept-desc">Description</Label>
                                            <Input
                                                id="edit-dept-desc"
                                                value={editDeptForm.description}
                                                onChange={(e) => setEditDeptForm({ ...editDeptForm, description: e.target.value })}
                                            />
                                        </div>
                                        <div className="flex gap-2 justify-end">
                                            <Button type="button" variant="outline" onClick={() => setEditingDept(null)}>Cancel</Button>
                                            <Button type="submit" disabled={updatingDept}>Save</Button>
                                        </div>
                                    </form>
                                </div>
                            )}

                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Name</TableHead>
                                            <TableHead>Description</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {departments.map((dept) => (
                                            <TableRow key={dept.id}>
                                                <TableCell>{dept.name}</TableCell>
                                                <TableCell className="whitespace-normal max-w-xs">{dept.description || '-'}</TableCell>
                                                <TableCell className="text-right space-x-2">
                                                    <Button variant="ghost" size="icon" onClick={() => handleUpdate('department', dept)}>
                                                        <Pencil className="h-4 w-4" />
                                                    </Button>
                                                    <Button variant="ghost" size="icon" onClick={() => handleDelete('department', dept.id)}>
                                                        <Trash2 className="h-4 w-4 text-red-600" />
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        {departments.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={3} className="text-center text-muted-foreground">No departments yet.</TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    )}
                </Card>

                <Card className="h-full">
                    <CardHeader onClick={() => toggleSection('designations')} className="cursor-pointer flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Designations</CardTitle>
                            <CardDescription>Map roles to departments.</CardDescription>
                        </div>
                        <ChevronDown className={`h-5 w-5 transition-transform ${openSections.designations ? 'rotate-180' : ''}`} />
                    </CardHeader>
                    {openSections.designations && (
                        <CardContent className="space-y-4">
                            <form className="grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={handleCreateDesg}>
                                <div className="space-y-1">
                                    <Label htmlFor="desg-name">Name</Label>
                                    <Input
                                        id="desg-name"
                                        value={desgForm.name}
                                        onChange={(e) => setDesgForm({ ...desgForm, name: e.target.value })}
                                        placeholder="e.g. Sales Executive"
                                        required
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="desg-dept">Department (optional)</Label>
                                    <select
                                        id="desg-dept"
                                        className="block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                        value={desgForm.departmentId}
                                        onChange={(e) => setDesgForm({ ...desgForm, departmentId: e.target.value })}
                                    >
                                        <option value="">Unassigned</option>
                                        {departments.map((d) => (
                                            <option key={d.id} value={d.id}>{d.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="space-y-1 md:col-span-2">
                                    <Label htmlFor="desg-desc">Description</Label>
                                    <Input
                                        id="desg-desc"
                                        value={desgForm.description}
                                        onChange={(e) => setDesgForm({ ...desgForm, description: e.target.value })}
                                        placeholder="Optional description"
                                    />
                                </div>
                                <div className="md:col-span-2 flex justify-end">
                                    <Button type="submit" disabled={creatingDesg}>
                                        <Plus className="h-4 w-4 mr-2" /> Add Designation
                                    </Button>
                                </div>
                            </form>

                            <Separator />

                            {editingDesg && (
                                <div className="bg-blue-50 border border-blue-200 rounded p-4">
                                    <h3 className="font-semibold mb-3">Edit Designation</h3>
                                    <form onSubmit={handleSaveEditDesg} className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        <div className="space-y-1">
                                            <Label htmlFor="edit-desg-name">Name</Label>
                                            <Input
                                                id="edit-desg-name"
                                                value={editDesgForm.name}
                                                onChange={(e) => setEditDesgForm({ ...editDesgForm, name: e.target.value })}
                                                required
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label htmlFor="edit-desg-dept">Department</Label>
                                            <select
                                                id="edit-desg-dept"
                                                className="block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                                value={editDesgForm.departmentId}
                                                onChange={(e) => setEditDesgForm({ ...editDesgForm, departmentId: e.target.value })}
                                            >
                                                <option value="">Unassigned</option>
                                                {departments.map((d) => (
                                                    <option key={d.id} value={d.id}>{d.name}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="space-y-1 md:col-span-2">
                                            <Label htmlFor="edit-desg-desc">Description</Label>
                                            <Input
                                                id="edit-desg-desc"
                                                value={editDesgForm.description}
                                                onChange={(e) => setEditDesgForm({ ...editDesgForm, description: e.target.value })}
                                            />
                                        </div>
                                        <div className="md:col-span-2 flex gap-2 justify-end">
                                            <Button type="button" variant="outline" onClick={() => setEditingDesg(null)}>Cancel</Button>
                                            <Button type="submit" disabled={updatingDesg}>Save</Button>
                                        </div>
                                    </form>
                                </div>
                            )}

                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Name</TableHead>
                                            <TableHead>Department</TableHead>
                                            <TableHead>Description</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {designations.map((desg) => (
                                            <TableRow key={desg.id}>
                                                <TableCell>{desg.name}</TableCell>
                                                <TableCell>{desg.department?.name || '-'}</TableCell>
                                                <TableCell className="whitespace-normal max-w-xs">{desg.description || '-'}</TableCell>
                                                <TableCell className="text-right space-x-2">
                                                    <Button variant="ghost" size="icon" onClick={() => handleUpdate('designation', desg)}>
                                                        <Pencil className="h-4 w-4" />
                                                    </Button>
                                                    <Button variant="ghost" size="icon" onClick={() => handleDelete('designation', desg.id)}>
                                                        <Trash2 className="h-4 w-4 text-red-600" />
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        {designations.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={4} className="text-center text-muted-foreground">No designations yet.</TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    )}
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="h-full">
                    <CardHeader onClick={() => toggleSection('categories')} className="cursor-pointer flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Categories</CardTitle>
                            <CardDescription>Create and manage product categories.</CardDescription>
                        </div>
                        <ChevronDown className={`h-5 w-5 transition-transform ${openSections.categories ? 'rotate-180' : ''}`} />
                    </CardHeader>
                    {openSections.categories && (
                        <CardContent className="space-y-4">
                            <form className="grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={handleCreateCategory}>
                                <div className="space-y-1">
                                    <Label htmlFor="cat-name">Name</Label>
                                    <Input
                                        id="cat-name"
                                        value={categoryForm.name}
                                        onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                                        placeholder="e.g. Electronics"
                                        required
                                    />
                                </div>
                                <div className="space-y-1 md:col-span-2">
                                    <Label htmlFor="cat-desc">Description</Label>
                                    <Textarea
                                        id="cat-desc"
                                        value={categoryForm.description}
                                        onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                                        placeholder="Optional description"
                                        rows={2}
                                    />
                                </div>
                                <div className="md:col-span-2 flex justify-end">
                                    <Button type="submit" disabled={creatingCategory}>
                                        <Plus className="h-4 w-4 mr-2" /> Add Category
                                    </Button>
                                </div>
                            </form>

                            <Separator />

                            {editingCategory && (
                                <div className="bg-blue-50 border border-blue-200 rounded p-4">
                                    <h3 className="font-semibold mb-3">Edit Category</h3>
                                    <form onSubmit={handleSaveEditCategory} className="grid grid-cols-1 gap-3">
                                        <div className="space-y-1">
                                            <Label htmlFor="edit-cat-name">Name</Label>
                                            <Input
                                                id="edit-cat-name"
                                                value={editCategoryForm.name}
                                                onChange={(e) => setEditCategoryForm({ ...editCategoryForm, name: e.target.value })}
                                                required
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label htmlFor="edit-cat-desc">Description</Label>
                                            <Textarea
                                                id="edit-cat-desc"
                                                value={editCategoryForm.description}
                                                onChange={(e) => setEditCategoryForm({ ...editCategoryForm, description: e.target.value })}
                                                rows={2}
                                            />
                                        </div>
                                        <div className="flex gap-2 justify-end">
                                            <Button type="button" variant="outline" onClick={() => setEditingCategory(null)}>Cancel</Button>
                                            <Button type="submit" disabled={updatingCategory}>Save</Button>
                                        </div>
                                    </form>
                                </div>
                            )}

                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Name</TableHead>
                                            <TableHead>Description</TableHead>
                                            <TableHead>Products</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {categories.map((cat) => (
                                            <TableRow key={cat.id}>
                                                <TableCell>{cat.name}</TableCell>
                                                <TableCell className="whitespace-normal max-w-xs">{cat.description || '-'}</TableCell>
                                                <TableCell>{cat._count?.products || 0}</TableCell>
                                                <TableCell className="text-right space-x-2">
                                                    <Button variant="ghost" size="icon" onClick={() => handleUpdate('category', cat)}>
                                                        <Pencil className="h-4 w-4" />
                                                    </Button>
                                                    <Button variant="ghost" size="icon" onClick={() => handleDelete('category', cat.id)}>
                                                        <Trash2 className="h-4 w-4 text-red-600" />
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        {categories.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={4} className="text-center text-muted-foreground">No categories yet.</TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    )}
                </Card>

                <Card className="h-full">
                    <CardHeader onClick={() => toggleSection('warehouses')} className="cursor-pointer flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Warehouses</CardTitle>
                            <CardDescription>Manage stock locations and status.</CardDescription>
                        </div>
                        <ChevronDown className={`h-5 w-5 transition-transform ${openSections.warehouses ? 'rotate-180' : ''}`} />
                    </CardHeader>
                    {openSections.warehouses && (
                        <CardContent className="space-y-4">
                            <form className="grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={handleCreateWarehouse}>
                                <div className="space-y-1">
                                    <Label htmlFor="wh-name">Name</Label>
                                    <Input
                                        id="wh-name"
                                        value={warehouseForm.name}
                                        onChange={(e) => setWarehouseForm({ ...warehouseForm, name: e.target.value })}
                                        placeholder="e.g. East Hub"
                                        required
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="wh-code">Code</Label>
                                    <Input
                                        id="wh-code"
                                        value={warehouseForm.code}
                                        onChange={(e) => setWarehouseForm({ ...warehouseForm, code: e.target.value })}
                                        placeholder="e.g. EAST-01"
                                        required
                                    />
                                </div>
                                <div className="space-y-1 md:col-span-2">
                                    <Label>Address</Label>
                                    <div className="space-y-2">
                                        {warehouseForm.addressEntries.map((entry, idx) => (
                                            <div key={idx} className="grid grid-cols-1 md:grid-cols-6 gap-2 items-center">
                                                <Input
                                                    placeholder="Key (e.g. line1)"
                                                    value={entry.key}
                                                    onChange={(e) => {
                                                        const next = [...warehouseForm.addressEntries];
                                                        next[idx] = { ...next[idx], key: e.target.value };
                                                        setWarehouseForm({ ...warehouseForm, addressEntries: next });
                                                    }}
                                                    className="md:col-span-2"
                                                />
                                                <Input
                                                    placeholder="Value"
                                                    value={entry.value}
                                                    onChange={(e) => {
                                                        const next = [...warehouseForm.addressEntries];
                                                        next[idx] = { ...next[idx], value: e.target.value };
                                                        setWarehouseForm({ ...warehouseForm, addressEntries: next });
                                                    }}
                                                    className="md:col-span-3"
                                                />
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => {
                                                        const next = warehouseForm.addressEntries.filter((_, i) => i !== idx);
                                                        setWarehouseForm({ ...warehouseForm, addressEntries: next.length ? next : [{ key: '', value: '' }] });
                                                    }}
                                                    aria-label="Remove field"
                                                >
                                                    <MinusCircle className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        ))}
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setWarehouseForm({ ...warehouseForm, addressEntries: [...warehouseForm.addressEntries, { key: '', value: '' }] })}
                                        >
                                            <Plus className="h-4 w-4 mr-2" /> Add Field
                                        </Button>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 md:col-span-2">
                                    <input
                                        id="wh-active"
                                        type="checkbox"
                                        className="h-4 w-4"
                                        checked={warehouseForm.isActive}
                                        onChange={(e) => setWarehouseForm({ ...warehouseForm, isActive: e.target.checked })}
                                    />
                                    <Label htmlFor="wh-active" className="text-sm">Active</Label>
                                </div>
                                <div className="md:col-span-2 flex justify-end">
                                    <Button type="submit" disabled={creatingWarehouse}>
                                        <Plus className="h-4 w-4 mr-2" /> Add Warehouse
                                    </Button>
                                </div>
                            </form>

                            <Separator />

                            {editingWarehouse && (
                                <div className="bg-blue-50 border border-blue-200 rounded p-4">
                                    <h3 className="font-semibold mb-3">Edit Warehouse</h3>
                                    <form onSubmit={handleSaveEditWarehouse} className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        <div className="space-y-1">
                                            <Label htmlFor="edit-wh-name">Name</Label>
                                            <Input
                                                id="edit-wh-name"
                                                value={editWarehouseForm.name}
                                                onChange={(e) => setEditWarehouseForm({ ...editWarehouseForm, name: e.target.value })}
                                                required
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label htmlFor="edit-wh-code">Code</Label>
                                            <Input
                                                id="edit-wh-code"
                                                value={editWarehouseForm.code}
                                                onChange={(e) => setEditWarehouseForm({ ...editWarehouseForm, code: e.target.value })}
                                                required
                                            />
                                        </div>
                                        <div className="space-y-1 md:col-span-2">
                                            <Label>Address</Label>
                                            <div className="space-y-2">
                                                {editWarehouseForm.addressEntries.map((entry, idx) => (
                                                    <div key={idx} className="grid grid-cols-1 md:grid-cols-6 gap-2 items-center">
                                                        <Input
                                                            placeholder="Key (e.g. line1)"
                                                            value={entry.key}
                                                            onChange={(e) => {
                                                                const next = [...editWarehouseForm.addressEntries];
                                                                next[idx] = { ...next[idx], key: e.target.value };
                                                                setEditWarehouseForm({ ...editWarehouseForm, addressEntries: next });
                                                            }}
                                                            className="md:col-span-2"
                                                        />
                                                        <Input
                                                            placeholder="Value"
                                                            value={entry.value}
                                                            onChange={(e) => {
                                                                const next = [...editWarehouseForm.addressEntries];
                                                                next[idx] = { ...next[idx], value: e.target.value };
                                                                setEditWarehouseForm({ ...editWarehouseForm, addressEntries: next });
                                                            }}
                                                            className="md:col-span-3"
                                                        />
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => {
                                                                const next = editWarehouseForm.addressEntries.filter((_, i) => i !== idx);
                                                                setEditWarehouseForm({ ...editWarehouseForm, addressEntries: next.length ? next : [{ key: '', value: '' }] });
                                                            }}
                                                            aria-label="Remove field"
                                                        >
                                                            <MinusCircle className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                ))}
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => setEditWarehouseForm({ ...editWarehouseForm, addressEntries: [...editWarehouseForm.addressEntries, { key: '', value: '' }] })}
                                                >
                                                    <Plus className="h-4 w-4 mr-2" /> Add Field
                                                </Button>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 md:col-span-2">
                                            <input
                                                id="edit-wh-active"
                                                type="checkbox"
                                                className="h-4 w-4"
                                                checked={editWarehouseForm.isActive}
                                                onChange={(e) => setEditWarehouseForm({ ...editWarehouseForm, isActive: e.target.checked })}
                                            />
                                            <Label htmlFor="edit-wh-active" className="text-sm">Active</Label>
                                        </div>
                                        <div className="md:col-span-2 flex gap-2 justify-end">
                                            <Button type="button" variant="outline" onClick={() => setEditingWarehouse(null)}>Cancel</Button>
                                            <Button type="submit" disabled={updatingWarehouse}>Save</Button>
                                        </div>
                                    </form>
                                </div>
                            )}

                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Name</TableHead>
                                            <TableHead>Code</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Stocks</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {warehouses.map((wh) => (
                                            <TableRow key={wh.id}>
                                                <TableCell>{wh.name}</TableCell>
                                                <TableCell>{wh.code}</TableCell>
                                                <TableCell>
                                                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${wh.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-700'}`}>
                                                        {wh.isActive ? 'Active' : 'Inactive'}
                                                    </span>
                                                </TableCell>
                                                <TableCell>{wh._count?.stocks || 0}</TableCell>
                                                <TableCell className="text-right space-x-2">
                                                    <Button variant="ghost" size="icon" onClick={() => handleUpdate('warehouse', wh)}>
                                                        <Pencil className="h-4 w-4" />
                                                    </Button>
                                                    <Button variant="ghost" size="icon" onClick={() => handleDelete('warehouse', wh.id)}>
                                                        <Trash2 className="h-4 w-4 text-red-600" />
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        {warehouses.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={5} className="text-center text-muted-foreground">No warehouses yet.</TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    )}
                </Card>
            </div>
        </div>
    );
}
