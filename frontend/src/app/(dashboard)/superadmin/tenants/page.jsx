'use client';

import { useState, useEffect } from 'react';
import { Check, X, Calendar, Users, TrendingUp, PlayCircle, StopCircle, Clock } from 'lucide-react';
import api from '@/lib/api';
import { toast } from 'sonner';

export default function TenantsPage() {
    const [tenants, setTenants] = useState([]);
    const [plans, setPlans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedTenant, setSelectedTenant] = useState(null);
    const [showActivateModal, setShowActivateModal] = useState(false);
    const [showDeactivateModal, setShowDeactivateModal] = useState(false);
    const [showExtendModal, setShowExtendModal] = useState(false);
    const [activateData, setActivateData] = useState({ planId: '', durationMonths: '1' });
    const [extendData, setExtendData] = useState({ durationMonths: '1' });
    const [deactivateReason, setDeactivateReason] = useState('');
    const [filters, setFilters] = useState({ status: '', search: '' });

    useEffect(() => {
        fetchTenants();
        fetchPlans();
    }, [filters]);

    const fetchTenants = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams();
            if (filters.status) params.append('status', filters.status);
            if (filters.search) params.append('search', filters.search);

            const response = await api.get(`/subscriptions/tenants?${params}`);
            setTenants(response.data.tenants || []);
        } catch (error) {
            toast.error('Failed to load tenants');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const fetchPlans = async () => {
        try {
            const response = await api.get('/subscriptions/plans');
            setPlans(response.data.plans || []);
        } catch (error) {
            console.error('Failed to load plans:', error);
        }
    };

    const handleActivate = async () => {
        try {
            await api.post(`/subscriptions/tenants/${selectedTenant.id}/activate`, {
                subscriptionPlanId: activateData.planId,
                durationMonths: parseInt(activateData.durationMonths),
            });
            toast.success('Tenant activated successfully');
            setShowActivateModal(false);
            setSelectedTenant(null);
            setActivateData({ planId: '', durationMonths: '1' });
            fetchTenants();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to activate tenant');
        }
    };

    const handleDeactivate = async () => {
        try {
            await api.post(`/subscriptions/tenants/${selectedTenant.id}/deactivate`, {
                reason: deactivateReason,
            });
            toast.success('Tenant deactivated successfully');
            setShowDeactivateModal(false);
            setSelectedTenant(null);
            setDeactivateReason('');
            fetchTenants();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to deactivate tenant');
        }
    };

    const handleExtend = async () => {
        try {
            await api.post(`/subscriptions/tenants/${selectedTenant.id}/extend`, {
                durationMonths: parseInt(extendData.durationMonths),
            });
            toast.success('Subscription extended successfully');
            setShowExtendModal(false);
            setSelectedTenant(null);
            setExtendData({ durationMonths: '1' });
            fetchTenants();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to extend subscription');
        }
    };

    const getStatusBadge = (status) => {
        const badges = {
            TRIAL: 'bg-purple-100 text-purple-800',
            ACTIVE: 'bg-green-100 text-green-800',
            EXPIRED: 'bg-red-100 text-red-800',
            CANCELLED: 'bg-gray-100 text-gray-800',
            SUSPENDED: 'bg-orange-100 text-orange-800',
        };
        return badges[status] || 'bg-gray-100 text-gray-800';
    };

    const getDaysRemaining = (endDate) => {
        if (!endDate) return null;
        const now = new Date();
        const end = new Date(endDate);
        const days = Math.ceil((end - now) / (1000 * 60 * 60 * 24));
        return days;
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-gray-500">Loading tenants...</div>
            </div>
        );
    }

    return (
        <div className="p-6">
            {/* Header */}
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-gray-900">Tenant Management</h1>
                <p className="text-gray-600 mt-1">Manage tenant subscriptions and access</p>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-lg shadow p-4 mb-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Search
                        </label>
                        <input
                            type="text"
                            value={filters.search}
                            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                            placeholder="Search by name or slug..."
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Status
                        </label>
                        <select
                            value={filters.status}
                            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="">All Statuses</option>
                            <option value="TRIAL">Trial</option>
                            <option value="ACTIVE">Active</option>
                            <option value="EXPIRED">Expired</option>
                            <option value="SUSPENDED">Suspended</option>
                            <option value="CANCELLED">Cancelled</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Tenants List */}
            <div className="bg-white rounded-lg shadow overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Tenant
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Plan
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Status
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Subscription
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Stats
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Actions
                            </th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {tenants.map((tenant) => {
                            const daysRemaining = getDaysRemaining(tenant.subscriptionEndDate);

                            return (
                                <tr key={tenant.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div>
                                            <div className="text-sm font-medium text-gray-900">{tenant.name}</div>
                                            <div className="text-sm text-gray-500">@{tenant.slug}</div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {tenant.subscriptionPlan ? (
                                            <div>
                                                <div className="text-sm font-medium text-gray-900">
                                                    {tenant.subscriptionPlan.name}
                                                </div>
                                                <div className="text-sm text-gray-500">
                                                    ₹{tenant.subscriptionPlan.price}/{tenant.subscriptionPlan.billingCycle}
                                                </div>
                                            </div>
                                        ) : (
                                            <span className="text-sm text-gray-400">No plan</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadge(tenant.subscriptionStatus)}`}>
                                            {tenant.subscriptionStatus}
                                        </span>
                                        {!tenant.isActive && (
                                            <div className="text-xs text-red-600 mt-1">Inactive</div>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {tenant.subscriptionEndDate ? (
                                            <div>
                                                <div className="flex items-center gap-1">
                                                    <Calendar className="w-4 h-4" />
                                                    {new Date(tenant.subscriptionEndDate).toLocaleDateString()}
                                                </div>
                                                {daysRemaining !== null && (
                                                    <div className={`text-xs mt-1 ${daysRemaining < 7 ? 'text-red-600 font-medium' : 'text-gray-500'}`}>
                                                        {daysRemaining > 0 ? `${daysRemaining} days left` : 'Expired'}
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <span className="text-gray-400">No end date</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        <div className="flex items-center gap-3">
                                            <div className="flex items-center gap-1" title="Users">
                                                <Users className="w-4 h-4" />
                                                {tenant._count.users}
                                            </div>
                                            <div className="flex items-center gap-1" title="Leads">
                                                <TrendingUp className="w-4 h-4" />
                                                {tenant._count.leads}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                        <div className="flex gap-2">
                                            {tenant.isActive ? (
                                                <>
                                                    <button
                                                        onClick={() => {
                                                            setSelectedTenant(tenant);
                                                            setExtendData({ durationMonths: '1' });
                                                            setShowExtendModal(true);
                                                        }}
                                                        className="text-blue-600 hover:text-blue-900 flex items-center gap-1"
                                                        title="Extend subscription"
                                                    >
                                                        <Clock className="w-4 h-4" />
                                                        Extend
                                                    </button>
                                                    <button
                                                        onClick={() => {
                                                            setSelectedTenant(tenant);
                                                            setDeactivateReason('');
                                                            setShowDeactivateModal(true);
                                                        }}
                                                        className="text-red-600 hover:text-red-900 flex items-center gap-1"
                                                        title="Deactivate tenant"
                                                    >
                                                        <StopCircle className="w-4 h-4" />
                                                        Deactivate
                                                    </button>
                                                </>
                                            ) : (
                                                <button
                                                    onClick={() => {
                                                        setSelectedTenant(tenant);
                                                        setActivateData({ planId: plans[0]?.id || '', durationMonths: '1' });
                                                        setShowActivateModal(true);
                                                    }}
                                                    className="text-green-600 hover:text-green-900 flex items-center gap-1"
                                                    title="Activate tenant"
                                                >
                                                    <PlayCircle className="w-4 h-4" />
                                                    Activate
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>

                {tenants.length === 0 && (
                    <div className="text-center py-12 text-gray-500">
                        No tenants found
                    </div>
                )}
            </div>

            {/* Activate Modal */}
            {showActivateModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
                        <h2 className="text-xl font-bold mb-4">Activate Tenant</h2>
                        <p className="text-gray-600 mb-4">
                            Activating: <strong>{selectedTenant?.name}</strong>
                        </p>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Select Plan *
                                </label>
                                <select
                                    value={activateData.planId}
                                    onChange={(e) => setActivateData({ ...activateData, planId: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                    required
                                >
                                    <option value="">Choose a plan</option>
                                    {plans.filter(p => p.isActive).map((plan) => (
                                        <option key={plan.id} value={plan.id}>
                                            {plan.name} - ₹{plan.price}/{plan.billingCycle}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Duration (Months) *
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    value={activateData.durationMonths}
                                    onChange={(e) => setActivateData({ ...activateData, durationMonths: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                    required
                                />
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={handleActivate}
                                disabled={!activateData.planId}
                                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-300"
                            >
                                Activate
                            </button>
                            <button
                                onClick={() => {
                                    setShowActivateModal(false);
                                    setSelectedTenant(null);
                                }}
                                className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Deactivate Modal */}
            {showDeactivateModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
                        <h2 className="text-xl font-bold mb-4 text-red-600">Deactivate Tenant</h2>
                        <p className="text-gray-600 mb-4">
                            Are you sure you want to deactivate <strong>{selectedTenant?.name}</strong>?
                        </p>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Reason (optional)
                            </label>
                            <textarea
                                value={deactivateReason}
                                onChange={(e) => setDeactivateReason(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                rows="3"
                                placeholder="Enter reason for deactivation..."
                            />
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={handleDeactivate}
                                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                            >
                                Deactivate
                            </button>
                            <button
                                onClick={() => {
                                    setShowDeactivateModal(false);
                                    setSelectedTenant(null);
                                }}
                                className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Extend Modal */}
            {showExtendModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
                        <h2 className="text-xl font-bold mb-4">Extend Subscription</h2>
                        <p className="text-gray-600 mb-4">
                            Extending subscription for: <strong>{selectedTenant?.name}</strong>
                        </p>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Additional Months *
                            </label>
                            <input
                                type="number"
                                min="1"
                                value={extendData.durationMonths}
                                onChange={(e) => setExtendData({ durationMonths: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                required
                            />
                            <p className="text-sm text-gray-500 mt-1">
                                Current end date: {selectedTenant?.subscriptionEndDate ? new Date(selectedTenant.subscriptionEndDate).toLocaleDateString() : 'N/A'}
                            </p>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={handleExtend}
                                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                            >
                                Extend
                            </button>
                            <button
                                onClick={() => {
                                    setShowExtendModal(false);
                                    setSelectedTenant(null);
                                }}
                                className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
