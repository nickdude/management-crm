'use client';

import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Users, Shield, Search, AlertCircle } from 'lucide-react';
import api from '@/lib/api';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { usePermissions } from '@/hooks/usePermissions';

export default function CustomRolesPage() {
    const router = useRouter();
    const { user } = useAuth();
    const { hasPermission } = usePermissions();
    const [roles, setRoles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterActive, setFilterActive] = useState('all');
    const [hasAccessPermission, setHasAccessPermission] = useState(true);

    useEffect(() => {
        // Check if user has permission to view roles (Admin/Manager only)
        const canAccess = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN' || user?.role === 'MANAGER';
        setHasAccessPermission(canAccess);
        if (!canAccess) {
            toast.error('You do not have permission to access this page');
        }
    }, [user]);

    useEffect(() => {
        if (hasAccessPermission) {
            fetchRoles();
        } else {
            setLoading(false);
        }
    }, [hasAccessPermission]);

    // Debug: Log user role
    useEffect(() => {
        if (user?.role) {
            console.log('Current user role:', user.role);
        }
    }, [user?.role]);

    const fetchRoles = async () => {
        if (!hasAccessPermission) return;

        try {
            setLoading(true);
            const params = new URLSearchParams();
            if (searchTerm) params.append('search', searchTerm);
            if (filterActive !== 'all') params.append('isActive', filterActive);

            const response = await api.get(`/custom-roles?${params}`);
            setRoles(response.data.roles || []);
        } catch (error) {
            // Don't show error toast if it's a permission error (handled by permission check)
            if (error.status !== 403) {
                toast.error('Failed to load roles');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id, name, userCount) => {
        if (userCount > 0) {
            toast.error(`Cannot delete role assigned to ${userCount} user(s)`);
            return;
        }

        if (!confirm(`Are you sure you want to delete role "${name}"?`)) return;

        try {
            await api.delete(`/custom-roles/${id}`);
            toast.success('Role deleted successfully');
            fetchRoles();
        } catch (error) {
            console.error('Delete error:', error);
            const message = error.response?.data?.message || error.message || 'Failed to delete role';
            toast.error(message);
        }
    };

    const handleSearch = () => {
        fetchRoles();
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-gray-500">Loading roles...</div>
            </div>
        );
    }

    // Permission denied UI
    if (!hasAccessPermission) {
        return (
            <div className="flex items-center justify-center h-[calc(100vh-200px)]">
                <div className="text-center max-w-md">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
                        <AlertCircle className="w-8 h-8 text-red-600" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
                    <p className="text-gray-600 mb-4">
                        You do not have permission to view custom roles. This page is only accessible to administrators and managers.
                    </p>
                    <button
                        onClick={() => router.push('/dashboard')}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                        Go to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    const canCreateRole = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';
    const canDeleteRole = canCreateRole; // Only admins can delete

    return (
        <div className="p-6">
            {/* Header */}
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Custom Roles</h1>
                    <p className="text-gray-600 mt-1">Create and manage custom roles with specific permissions</p>
                </div>
                <button
                    onClick={() => router.push('/settings/roles/new')}
                    disabled={!canCreateRole}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <Plus className="w-5 h-5" />
                    Create Role
                </button>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
                <div className="flex gap-4">
                    <div className="flex-1 relative">
                        <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search roles..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    <select
                        value={filterActive}
                        onChange={(e) => {
                            setFilterActive(e.target.value);
                            setTimeout(fetchRoles, 0);
                        }}
                        className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="all">All Status</option>
                        <option value="true">Active</option>
                        <option value="false">Inactive</option>
                    </select>
                    <button
                        onClick={handleSearch}
                        className="px-6 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                    >
                        Search
                    </button>
                </div>
            </div>

            {/* Roles List */}
            {roles.length === 0 ? (
                <div className="bg-white rounded-lg shadow-sm p-12 text-center">
                    <Shield className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No Custom Roles</h3>
                    <p className="text-gray-600 mb-6">Create your first custom role to assign specific permissions to your team members.</p>
                    <button
                        onClick={() => router.push('/settings/roles/new')}
                        disabled={!canCreateRole}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Plus className="w-5 h-5" />
                        Create Role
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {roles.map((role) => (
                        <div key={role.id} className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-blue-100 rounded-lg">
                                        <Shield className="w-6 h-6 text-blue-600" />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-gray-900">{role.name}</h3>
                                        <span className={`text-xs px-2 py-1 rounded-full ${role.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                                            }`}>
                                            {role.isActive ? 'Active' : 'Inactive'}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {role.description && (
                                <p className="text-sm text-gray-600 mb-4 line-clamp-2">{role.description}</p>
                            )}

                            <div className="space-y-3 mb-4">
                                <div className="flex items-center gap-2 text-sm text-gray-700">
                                    <Users className="w-4 h-4 text-gray-400" />
                                    <span>{role._count?.users || 0} user(s) assigned</span>
                                </div>
                                <div className="flex items-center gap-2 text-sm text-gray-700">
                                    <Shield className="w-4 h-4 text-gray-400" />
                                    <span>{role.permissions?.length || 0} module(s)</span>
                                </div>
                            </div>

                            <div className="flex gap-2 pt-4 border-t">
                                <button
                                    onClick={() => router.push(`/settings/roles/${role.id}`)}
                                    disabled={!canCreateRole}
                                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    title={!canCreateRole ? 'No permission to edit' : 'Edit role'}
                                >
                                    <Edit2 className="w-4 h-4" />
                                    Edit
                                </button>
                                <button
                                    onClick={() => handleDelete(role.id, role.name, role._count?.users || 0)}
                                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    disabled={!canDeleteRole || role._count?.users > 0}
                                    title={role._count?.users > 0 ? `Cannot delete: assigned to ${role._count.users} user(s)` : 'Delete role'}
                                >
                                    <Trash2 className="w-4 h-4" />
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
