'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Pencil, Trash2, Plus, RefreshCw, Eye } from 'lucide-react';

export default function StaffPage() {
    const { user, loading: authLoading } = useAuth();
    const [staff, setStaff] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [designations, setDesignations] = useState([]);
    const [roles, setRoles] = useState([]);
    const [loading, setLoading] = useState(false);
    const [creatingStaff, setCreatingStaff] = useState(false);
    const [assigningRole, setAssigningRole] = useState(null);
    const [staffForm, setStaffForm] = useState({
        email: '',
        password: '',
        firstName: '',
        lastName: '',
        phone: '',
        departmentId: '',
        designationId: '',
        customRoleId: ''
    });
    const [viewingStaff, setViewingStaff] = useState(null);
    const [editingStaff, setEditingStaff] = useState(null);
    const [editStaffForm, setEditStaffForm] = useState({});
    const [updatingStaff, setUpdatingStaff] = useState(false);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [staffRes, deptRes, desgRes, rolesRes] = await Promise.all([
                api.get('/organization/staff'),
                api.get('/organization/departments'),
                api.get('/organization/designations'),
                api.get('/custom-roles'),
            ]);
            const staffData = staffRes.data?.data?.staff ?? staffRes.data?.staff ?? staffRes.staff ?? [];
            const departmentData = deptRes.data?.data?.departments ?? deptRes.data?.departments ?? deptRes.departments ?? [];
            const designationData = desgRes.data?.data?.designations ?? desgRes.data?.designations ?? desgRes.designations ?? [];
            const roleData = rolesRes.data?.data?.roles ?? rolesRes.data?.roles ?? rolesRes.roles ?? [];

            setStaff(staffData);
            setDepartments(departmentData);
            setDesignations(designationData);
            setRoles(roleData);
        } catch (error) {
            // Permission errors are handled by UI, no need to log
            if (error.statusCode !== 403) {
                console.error('Failed to load staff data:', error);
            }
        } finally {
            setLoading(false);
        }
    };

    const canManageStaff = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';

    useEffect(() => {
        if (!authLoading && !canManageStaff) return;
        if (!authLoading && canManageStaff) {
            fetchData();
        }
    }, [canManageStaff, authLoading]);

    const handleCreateStaff = async (e) => {
        e.preventDefault();
        if (!staffForm.email.trim() || !staffForm.password.trim() || !staffForm.firstName.trim() || !staffForm.lastName.trim()) return;
        try {
            setCreatingStaff(true);
            await api.post('/organization/staff', {
                email: staffForm.email.trim(),
                password: staffForm.password,
                firstName: staffForm.firstName.trim(),
                lastName: staffForm.lastName.trim(),
                phone: staffForm.phone.trim() || undefined,
                departmentId: staffForm.departmentId || undefined,
                designationId: staffForm.designationId || undefined,
                customRoleId: staffForm.customRoleId || undefined,
            });
            setStaffForm({
                email: '',
                password: '',
                firstName: '',
                lastName: '',
                phone: '',
                departmentId: '',
                designationId: '',
                customRoleId: ''
            });
            await fetchData();
        } catch (error) {
            console.error('Failed to create staff:', error);
        } finally {
            setCreatingStaff(false);
        }
    };

    const handleViewStaff = (s) => {
        setViewingStaff(s);
    };

    const handleEditStaff = (s) => {
        setEditingStaff(s.id);
        setEditStaffForm({
            firstName: s.firstName,
            lastName: s.lastName,
            phone: s.phone || '',
            departmentId: s.department?.id || '',
            designationId: s.designation?.id || '',
            customRoleId: s.customRoleId || '',
            isActive: s.isActive
        });
    };

    const handleSaveEditStaff = async (e) => {
        e.preventDefault();
        if (!editStaffForm.firstName.trim() || !editStaffForm.lastName.trim()) return;
        try {
            setUpdatingStaff(true);
            await api.put(`/organization/staff/${editingStaff}`, {
                firstName: editStaffForm.firstName.trim(),
                lastName: editStaffForm.lastName.trim(),
                phone: editStaffForm.phone.trim() || undefined,
                departmentId: editStaffForm.departmentId || undefined,
                designationId: editStaffForm.designationId || undefined,
                customRoleId: editStaffForm.customRoleId === '' ? null : editStaffForm.customRoleId,
                isActive: editStaffForm.isActive
            });
            setEditingStaff(null);
            setEditStaffForm({});
            await fetchData();
        } catch (error) {
            console.error('Failed to update staff:', error);
        } finally {
            setUpdatingStaff(false);
        }
    };

    const handleDeleteStaff = async (id) => {
        if (!confirm('Are you sure you want to delete this staff member?')) return;
        try {
            await api.delete(`/organization/staff/${id}`);
            await fetchData();
        } catch (error) {
            console.error('Failed to delete staff:', error);
        }
    };

    const handleAssignRole = async (staffId, roleId) => {
        try {
            setAssigningRole(staffId);
            await api.post(`/custom-roles/users/${staffId}/assign`, {
                roleId: roleId || null
            });
            await fetchData();
        } catch (error) {
            console.error('Failed to assign role:', error);
        } finally {
            setAssigningRole(null);
        }
    };

    if (authLoading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (!canManageStaff) {
        return (
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold">Staff Management</h1>
                        <p className="text-muted-foreground">You need admin access to view and manage staff.</p>
                    </div>
                </div>
                <Card>
                    <CardContent className="py-8">
                        <p className="text-muted-foreground">Please sign in as an Admin or Super Admin to access staff management.</p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Staff Management</h1>
                    <p className="text-muted-foreground">Create and manage staff members in your organization.</p>
                </div>
                <Button variant="outline" onClick={fetchData} disabled={loading}>
                    <RefreshCw className="h-4 w-4 mr-2" /> Refresh
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Add New Staff</CardTitle>
                    <CardDescription>Create a new staff member with department and designation assignment.</CardDescription>
                </CardHeader>
                <CardContent>
                    <form className="grid grid-cols-1 md:grid-cols-3 gap-4" onSubmit={handleCreateStaff}>
                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                value={staffForm.email}
                                onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                                placeholder="staff@example.com"
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password">Password</Label>
                            <Input
                                id="password"
                                type="password"
                                value={staffForm.password}
                                onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                                placeholder="Min 6 characters"
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="firstName">First Name</Label>
                            <Input
                                id="firstName"
                                value={staffForm.firstName}
                                onChange={(e) => setStaffForm({ ...staffForm, firstName: e.target.value })}
                                placeholder="John"
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="lastName">Last Name</Label>
                            <Input
                                id="lastName"
                                value={staffForm.lastName}
                                onChange={(e) => setStaffForm({ ...staffForm, lastName: e.target.value })}
                                placeholder="Doe"
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="phone">Phone</Label>
                            <Input
                                id="phone"
                                value={staffForm.phone}
                                onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
                                placeholder="+1 (555) 000-0000"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="dept">Department</Label>
                            <select
                                id="dept"
                                className="block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                value={staffForm.departmentId}
                                onChange={(e) => setStaffForm({ ...staffForm, departmentId: e.target.value })}
                            >
                                <option value="">Unassigned</option>
                                {departments.map((d) => (
                                    <option key={d.id} value={d.id}>{d.name}</option>
                                ))}
                            </select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="desg">Designation</Label>
                            <select
                                id="desg"
                                className="block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                value={staffForm.designationId}
                                onChange={(e) => setStaffForm({ ...staffForm, designationId: e.target.value })}
                            >
                                <option value="">Unassigned</option>
                                {designations.map((d) => (
                                    <option key={d.id} value={d.id}>{d.name}</option>
                                ))}
                            </select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="role">Role</Label>
                            <select
                                id="role"
                                className="block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                value={staffForm.customRoleId}
                                onChange={(e) => setStaffForm({ ...staffForm, customRoleId: e.target.value })}
                            >
                                <option value="">No Role</option>
                                {roles.map((r) => (
                                    <option key={r.id} value={r.id}>{r.name}</option>
                                ))}
                            </select>
                        </div>
                        <div className="md:col-span-3 flex justify-end">
                            <Button type="submit" disabled={creatingStaff}>
                                <Plus className="h-4 w-4 mr-2" /> Add Staff
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>

            {editingStaff && (
                <Card className="border-blue-200 bg-blue-50">
                    <CardHeader>
                        <CardTitle>Edit Staff Profile</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSaveEditStaff} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="edit-firstName">First Name</Label>
                                <Input
                                    id="edit-firstName"
                                    value={editStaffForm.firstName}
                                    onChange={(e) => setEditStaffForm({ ...editStaffForm, firstName: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="edit-lastName">Last Name</Label>
                                <Input
                                    id="edit-lastName"
                                    value={editStaffForm.lastName}
                                    onChange={(e) => setEditStaffForm({ ...editStaffForm, lastName: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="edit-phone">Phone</Label>
                                <Input
                                    id="edit-phone"
                                    value={editStaffForm.phone}
                                    onChange={(e) => setEditStaffForm({ ...editStaffForm, phone: e.target.value })}
                                />
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="edit-dept">Department</Label>
                                <select
                                    id="edit-dept"
                                    className="block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                    value={editStaffForm.departmentId}
                                    onChange={(e) => setEditStaffForm({ ...editStaffForm, departmentId: e.target.value })}
                                >
                                    <option value="">Unassigned</option>
                                    {departments.map((d) => (
                                        <option key={d.id} value={d.id}>{d.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="edit-desg">Designation</Label>
                                <select
                                    id="edit-desg"
                                    className="block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                    value={editStaffForm.designationId}
                                    onChange={(e) => setEditStaffForm({ ...editStaffForm, designationId: e.target.value })}
                                >
                                    <option value="">Unassigned</option>
                                    {designations.map((d) => (
                                        <option key={d.id} value={d.id}>{d.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="edit-role">Role</Label>
                                <select
                                    id="edit-role"
                                    className="block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                    value={editStaffForm.customRoleId}
                                    onChange={(e) => setEditStaffForm({ ...editStaffForm, customRoleId: e.target.value })}
                                >
                                    <option value="">No Role</option>
                                    {roles.map((r) => (
                                        <option key={r.id} value={r.id}>{r.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1">
                                <Label>Status</Label>
                                <div className="flex items-center h-10">
                                    <label className="flex items-center cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={editStaffForm.isActive}
                                            onChange={(e) => setEditStaffForm({ ...editStaffForm, isActive: e.target.checked })}
                                            className="mr-2"
                                        />
                                        <span className="text-sm">Active</span>
                                    </label>
                                </div>
                            </div>
                            <div className="md:col-span-3 flex gap-2 justify-end">
                                <Button type="button" variant="outline" onClick={() => setEditingStaff(null)}>Cancel</Button>
                                <Button type="submit" disabled={updatingStaff}>Save</Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}

            <Card>
                <CardHeader>
                    <CardTitle>Staff Members</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Email</TableHead>
                                    <TableHead>Department</TableHead>
                                    <TableHead>Designation</TableHead>
                                    <TableHead>Role</TableHead>
                                    <TableHead>Phone</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {staff.map((s) => (
                                    <TableRow key={s.id}>
                                        <TableCell className="font-medium">{s.firstName} {s.lastName}</TableCell>
                                        <TableCell className="text-sm">{s.email}</TableCell>
                                        <TableCell>{s.department?.name || '-'}</TableCell>
                                        <TableCell>{s.designation?.name || '-'}</TableCell>
                                        <TableCell>
                                            <select
                                                className="block w-full rounded-md border border-input bg-background px-2 py-1 text-sm"
                                                value={s.customRoleId || ''}
                                                onChange={(e) => handleAssignRole(s.id, e.target.value)}
                                                disabled={assigningRole === s.id}
                                            >
                                                <option value="">No Role</option>
                                                {roles.map((r) => (
                                                    <option key={r.id} value={r.id}>{r.name}</option>
                                                ))}
                                            </select>
                                        </TableCell>
                                        <TableCell>{s.phone || '-'}</TableCell>
                                        <TableCell>
                                            <Badge variant={s.isActive ? 'default' : 'destructive'}>
                                                {s.isActive ? 'Active' : 'Inactive'}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right space-x-2">
                                            <Button variant="ghost" size="icon" onClick={() => handleViewStaff(s)}>
                                                <Eye className="h-4 w-4" />
                                            </Button>
                                            <Button variant="ghost" size="icon" onClick={() => handleEditStaff(s)}>
                                                <Pencil className="h-4 w-4" />
                                            </Button>
                                            <Button variant="ghost" size="icon" onClick={() => handleDeleteStaff(s.id)}>
                                                <Trash2 className="h-4 w-4 text-red-600" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {staff.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={8} className="text-center text-muted-foreground">No staff members yet.</TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            {viewingStaff && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <Card className="w-full max-w-md mx-4">
                        <CardHeader>
                            <div className="flex justify-between items-start">
                                <div>
                                    <CardTitle>{viewingStaff.firstName} {viewingStaff.lastName}</CardTitle>
                                    <CardDescription>{viewingStaff.email}</CardDescription>
                                </div>
                                <Button variant="ghost" size="sm" onClick={() => setViewingStaff(null)}>✕</Button>
                            </div>
                        </CardHeader>
                        <Separator />
                        <CardContent className="pt-6 space-y-4">
                            <div>
                                <p className="text-sm text-muted-foreground">Phone</p>
                                <p className="font-medium">{viewingStaff.phone || '-'}</p>
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Department</p>
                                <p className="font-medium">{viewingStaff.department?.name || '-'}</p>
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Designation</p>
                                <p className="font-medium">{viewingStaff.designation?.name || '-'}</p>
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Status</p>
                                <Badge variant={viewingStaff.isActive ? 'default' : 'destructive'}>
                                    {viewingStaff.isActive ? 'Active' : 'Inactive'}
                                </Badge>
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Joined</p>
                                <p className="font-medium">{new Date(viewingStaff.createdAt).toLocaleDateString()}</p>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    );
}
