'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Save, Shield, Check } from 'lucide-react';
import api from '@/lib/api';
import { toast } from 'sonner';

export default function RoleFormPage() {
    const router = useRouter();
    const params = useParams();
    const isEdit = params?.id && params.id !== 'new';

    const [loading, setLoading] = useState(false);
    const [availableModules, setAvailableModules] = useState([]);
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        isActive: true,
    });
    const [selectedPermissions, setSelectedPermissions] = useState({});

    useEffect(() => {
        fetchAvailablePermissions();
        if (isEdit) {
            fetchRole();
        }
    }, [isEdit]);

    const fetchAvailablePermissions = async () => {
        try {
            const response = await api.get('/custom-roles/permissions');
            setAvailableModules(response.data.modules || []);

            // Initialize empty permissions
            const initial = {};
            response.data.modules.forEach(mod => {
                initial[mod.module] = [];
            });
            setSelectedPermissions(initial);
        } catch (error) {
            toast.error('Failed to load permissions');
        }
    };

    const fetchRole = async () => {
        try {
            setLoading(true);
            const response = await api.get(`/custom-roles/${params.id}`);
            const role = response.data.role;

            setFormData({
                name: role.name,
                description: role.description || '',
                isActive: role.isActive,
            });

            // Convert permissions array to object
            const perms = {};
            role.permissions.forEach(perm => {
                perms[perm.module] = perm.actions;
            });
            setSelectedPermissions(perms);
        } catch (error) {
            toast.error('Failed to load role');
            router.push('/settings/roles');
        } finally {
            setLoading(false);
        }
    };

    const toggleAction = (module, action) => {
        setSelectedPermissions(prev => {
            const current = prev[module] || [];
            const updated = current.includes(action)
                ? current.filter(a => a !== action)
                : [...current, action];
            return { ...prev, [module]: updated };
        });
    };

    const toggleModule = (module, actions) => {
        setSelectedPermissions(prev => {
            const current = prev[module] || [];
            const allSelected = actions.every(action => current.includes(action));
            return {
                ...prev,
                [module]: allSelected ? [] : actions
            };
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.name.trim()) {
            toast.error('Role name is required');
            return;
        }

        // Convert permissions object to array format
        const permissions = Object.entries(selectedPermissions)
            .filter(([_, actions]) => actions.length > 0)
            .map(([module, actions]) => ({ module, actions }));

        if (permissions.length === 0) {
            toast.error('Please select at least one permission');
            return;
        }

        try {
            setLoading(true);
            const data = { ...formData, permissions };

            if (isEdit) {
                await api.put(`/custom-roles/${params.id}`, data);
                toast.success('Role updated successfully');
            } else {
                await api.post('/custom-roles', data);
                toast.success('Role created successfully');
            }

            router.push('/settings/roles');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to save role');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-6 max-w-5xl mx-auto">
            {/* Header */}
            <div className="mb-6">
                <button
                    onClick={() => router.back()}
                    className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
                >
                    <ArrowLeft className="w-5 h-5" />
                    Back
                </button>
                <h1 className="text-2xl font-bold text-gray-900">
                    {isEdit ? 'Edit Role' : 'Create New Role'}
                </h1>
                <p className="text-gray-600 mt-1">
                    {isEdit ? 'Update role details and permissions' : 'Define a custom role with specific permissions'}
                </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Basic Information */}
                <div className="bg-white rounded-lg shadow-sm p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Basic Information</h2>

                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Role Name *
                            </label>
                            <input
                                type="text"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                placeholder="e.g., Sales Manager, Content Editor"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Description
                            </label>
                            <textarea
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                placeholder="Brief description of this role..."
                                rows="3"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            />
                        </div>

                        <div className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                id="isActive"
                                checked={formData.isActive}
                                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                                className="w-4 h-4 text-blue-600 rounded"
                            />
                            <label htmlFor="isActive" className="text-sm text-gray-700">
                                Active (users can be assigned to this role)
                            </label>
                        </div>
                    </div>
                </div>

                {/* Permissions */}
                <div className="bg-white rounded-lg shadow-sm p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Permissions</h2>
                    <p className="text-sm text-gray-600 mb-6">
                        Select which modules and actions this role can access
                    </p>

                    <div className="space-y-4">
                        {availableModules.map((module) => {
                            const currentPerms = selectedPermissions[module.module] || [];
                            const allSelected = module.actions.every(action => currentPerms.includes(action));

                            return (
                                <div key={module.module} className="border border-gray-200 rounded-lg p-4">
                                    <div className="flex items-center justify-between mb-3">
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={allSelected}
                                                onChange={() => toggleModule(module.module, module.actions)}
                                                className="w-4 h-4 text-blue-600 rounded"
                                            />
                                            <span className="font-medium text-gray-900 capitalize">
                                                {module.module}
                                            </span>
                                        </label>
                                        <span className="text-sm text-gray-500">
                                            {currentPerms.length}/{module.actions.length} selected
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                        {module.actions.map((action) => (
                                            <label
                                                key={action}
                                                className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={currentPerms.includes(action)}
                                                    onChange={() => toggleAction(module.module, action)}
                                                    className="w-4 h-4 text-blue-600 rounded"
                                                />
                                                <span className="text-sm text-gray-700 capitalize">{action}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3">
                    <button
                        type="submit"
                        disabled={loading}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                    >
                        <Save className="w-5 h-5" />
                        {loading ? 'Saving...' : isEdit ? 'Update Role' : 'Create Role'}
                    </button>
                    <button
                        type="button"
                        onClick={() => router.back()}
                        className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                    >
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    );
}
