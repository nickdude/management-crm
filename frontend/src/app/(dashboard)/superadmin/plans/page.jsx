'use client';

import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Check, X, TrendingUp, Users, Database, CheckCircle } from 'lucide-react';
import api from '@/lib/api';
import { toast } from 'sonner';

export default function PlansPage() {
    const [plans, setPlans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingPlan, setEditingPlan] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        slug: '',
        description: '',
        price: '',
        billingCycle: 'MONTHLY',
        maxUsers: '5',
        maxLeads: '1000',
        maxStorage: '1024',
        features: '{}',
        isActive: true,
        isPopular: false,
    });
    const [featuresUI, setFeaturesUI] = useState([]);

    useEffect(() => {
        fetchPlans();
    }, []);

    const fetchPlans = async () => {
        try {
            setLoading(true);
            const response = await api.get('/subscriptions/plans');
            setPlans(response.data.plans || []);
        } catch (error) {
            toast.error('Failed to load plans');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            // Convert featuresUI array to object
            const featuresObj = {};
            featuresUI.forEach(({ key, value }) => {
                if (key.trim()) {
                    featuresObj[key.trim()] = value;
                }
            });

            const data = {
                ...formData,
                price: parseFloat(formData.price),
                maxUsers: parseInt(formData.maxUsers),
                maxLeads: parseInt(formData.maxLeads),
                maxStorage: parseInt(formData.maxStorage),
                features: featuresObj,
            };

            if (editingPlan) {
                await api.put(`/subscriptions/plans/${editingPlan.id}`, data);
                toast.success('Plan updated successfully');
            } else {
                await api.post('/subscriptions/plans', data);
                toast.success('Plan created successfully');
            }

            setShowModal(false);
            setEditingPlan(null);
            resetForm();
            fetchPlans();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to save plan');
        }
    };

    const handleEdit = (plan) => {
        setEditingPlan(plan);
        setFormData({
            name: plan.name,
            slug: plan.slug,
            description: plan.description || '',
            price: plan.price.toString(),
            billingCycle: plan.billingCycle,
            maxUsers: plan.maxUsers.toString(),
            maxLeads: plan.maxLeads.toString(),
            maxStorage: plan.maxStorage.toString(),
            features: JSON.stringify(plan.features, null, 2),
            isActive: plan.isActive,
            isPopular: plan.isPopular,
        });

        // Convert features object to UI array
        const featuresArray = Object.entries(plan.features || {}).map(([key, value]) => ({
            key,
            value: typeof value === 'boolean' ? value : value.toString()
        }));
        setFeaturesUI(featuresArray.length > 0 ? featuresArray : [{ key: '', value: '' }]);

        setShowModal(true);
    };

    const handleDelete = async (id) => {
        if (!confirm('Are you sure you want to delete this plan?')) return;

        try {
            await api.delete(`/subscriptions/plans/${id}`);
            toast.success('Plan deleted successfully');
            fetchPlans();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to delete plan');
        }
    };

    const resetForm = () => {
        setFormData({
            name: '',
            slug: '',
            description: '',
            price: '',
            billingCycle: 'MONTHLY',
            maxUsers: '5',
            maxLeads: '1000',
            maxStorage: '1024',
            features: '{}',
            isActive: true,
            isPopular: false,
        });
        setFeaturesUI([{ key: '', value: '' }]);
    };

    const addFeatureRow = () => {
        setFeaturesUI([...featuresUI, { key: '', value: '' }]);
    };

    const removeFeatureRow = (index) => {
        setFeaturesUI(featuresUI.filter((_, i) => i !== index));
    };

    const updateFeature = (index, field, value) => {
        const updated = [...featuresUI];
        updated[index][field] = value;
        setFeaturesUI(updated);
    };

    const getBillingLabel = (cycle) => {
        const labels = {
            MONTHLY: '/month',
            QUARTERLY: '/quarter',
            YEARLY: '/year',
        };
        return labels[cycle] || '';
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-gray-500">Loading plans...</div>
            </div>
        );
    }

    return (
        <div className="p-6">
            {/* Header */}
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Subscription Plans</h1>
                    <p className="text-gray-600 mt-1">Manage pricing plans for tenants</p>
                </div>
                <button
                    onClick={() => {
                        setEditingPlan(null);
                        resetForm();
                        setShowModal(true);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                    <Plus className="w-4 h-4" />
                    Create Plan
                </button>
            </div>

            {/* Plans Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {plans.map((plan) => (
                    <div
                        key={plan.id}
                        className={`bg-white rounded-lg shadow-md border-2 ${plan.isPopular ? 'border-blue-500' : 'border-gray-200'
                            } p-6 hover:shadow-lg transition-shadow`}
                    >
                        {plan.isPopular && (
                            <div className="bg-blue-500 text-white text-xs font-bold px-3 py-1 rounded-full inline-block mb-3">
                                POPULAR
                            </div>
                        )}

                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <h3 className="text-xl font-bold text-gray-900">{plan.name}</h3>
                                <p className="text-gray-600 text-sm mt-1">{plan.description}</p>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => handleEdit(plan)}
                                    className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                                >
                                    <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => handleDelete(plan.id)}
                                    className="p-2 text-red-600 hover:bg-red-50 rounded"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        <div className="mb-6">
                            <div className="flex items-baseline gap-1">
                                <span className="text-3xl font-bold text-gray-900">₹{plan.price}</span>
                                <span className="text-gray-600">{getBillingLabel(plan.billingCycle)}</span>
                            </div>
                        </div>

                        <div className="space-y-3 mb-6">
                            <div className="flex items-center gap-2 text-sm text-gray-700">
                                <Users className="w-4 h-4 text-blue-500" />
                                <span>{plan.maxUsers} Users</span>
                            </div>
                            <div className="flex items-center gap-2 text-sm text-gray-700">
                                <TrendingUp className="w-4 h-4 text-green-500" />
                                <span>{plan.maxLeads.toLocaleString()} Leads</span>
                            </div>
                            <div className="flex items-center gap-2 text-sm text-gray-700">
                                <Database className="w-4 h-4 text-purple-500" />
                                <span>{plan.maxStorage} MB Storage</span>
                            </div>
                        </div>

                        {/* Features Display */}
                        {plan.features && Object.keys(plan.features).length > 0 && (
                            <div className="mb-6 pt-4 border-t border-gray-200">
                                <h4 className="text-sm font-semibold text-gray-700 mb-3">Features</h4>
                                <div className="space-y-2">
                                    {Object.entries(plan.features).map(([key, value]) => (
                                        <div key={key} className="flex items-start gap-2 text-sm">
                                            <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                                            <div>
                                                <span className="font-medium text-gray-700">{key}:</span>
                                                <span className="text-gray-600 ml-1">
                                                    {typeof value === 'boolean' ? (value ? 'Yes' : 'No') : value}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="flex items-center gap-2">
                            {plan.isActive ? (
                                <span className="flex items-center gap-1 text-green-600 text-sm">
                                    <Check className="w-4 h-4" />
                                    Active
                                </span>
                            ) : (
                                <span className="flex items-center gap-1 text-red-600 text-sm">
                                    <X className="w-4 h-4" />
                                    Inactive
                                </span>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {/* Create/Edit Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                        <div className="p-6">
                            <h2 className="text-2xl font-bold mb-6">
                                {editingPlan ? 'Edit Plan' : 'Create Plan'}
                            </h2>

                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Plan Name *
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Slug *
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.slug}
                                            onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                            required
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Description
                                    </label>
                                    <textarea
                                        value={formData.description}
                                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                        rows="2"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Price (₹) *
                                        </label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            value={formData.price}
                                            onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Billing Cycle *
                                        </label>
                                        <select
                                            value={formData.billingCycle}
                                            onChange={(e) => setFormData({ ...formData, billingCycle: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="MONTHLY">Monthly</option>
                                            <option value="QUARTERLY">Quarterly</option>
                                            <option value="YEARLY">Yearly</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="grid grid-cols-3 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Max Users *
                                        </label>
                                        <input
                                            type="number"
                                            value={formData.maxUsers}
                                            onChange={(e) => setFormData({ ...formData, maxUsers: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Max Leads *
                                        </label>
                                        <input
                                            type="number"
                                            value={formData.maxLeads}
                                            onChange={(e) => setFormData({ ...formData, maxLeads: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Max Storage (MB) *
                                        </label>
                                        <input
                                            type="number"
                                            value={formData.maxStorage}
                                            onChange={(e) => setFormData({ ...formData, maxStorage: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                            required
                                        />
                                    </div>
                                </div>

                                <div>
                                    <div className="flex justify-between items-center mb-2">
                                        <label className="block text-sm font-medium text-gray-700">
                                            Features
                                        </label>
                                        <button
                                            type="button"
                                            onClick={addFeatureRow}
                                            className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
                                        >
                                            <Plus className="w-4 h-4" />
                                            Add Feature
                                        </button>
                                    </div>
                                    <div className="space-y-2 max-h-60 overflow-y-auto">
                                        {featuresUI.map((feature, index) => (
                                            <div key={index} className="flex gap-2">
                                                <input
                                                    type="text"
                                                    value={feature.key}
                                                    onChange={(e) => updateFeature(index, 'key', e.target.value)}
                                                    placeholder="Feature name"
                                                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                                                />
                                                <input
                                                    type="text"
                                                    value={feature.value}
                                                    onChange={(e) => updateFeature(index, 'value', e.target.value)}
                                                    placeholder="Value (true/false or text)"
                                                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                                                />
                                                {featuresUI.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => removeFeatureRow(index)}
                                                        className="p-2 text-red-600 hover:bg-red-50 rounded"
                                                    >
                                                        <X className="w-4 h-4" />
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex gap-4">
                                    <label className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            checked={formData.isActive}
                                            onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                                            className="w-4 h-4 text-blue-600 rounded"
                                        />
                                        <span className="text-sm text-gray-700">Active</span>
                                    </label>

                                    <label className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            checked={formData.isPopular}
                                            onChange={(e) => setFormData({ ...formData, isPopular: e.target.checked })}
                                            className="w-4 h-4 text-blue-600 rounded"
                                        />
                                        <span className="text-sm text-gray-700">Popular</span>
                                    </label>
                                </div>

                                <div className="flex gap-3 pt-4">
                                    <button
                                        type="submit"
                                        className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                                    >
                                        {editingPlan ? 'Update Plan' : 'Create Plan'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowModal(false);
                                            setEditingPlan(null);
                                            resetForm();
                                        }}
                                        className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
