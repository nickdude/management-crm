'use client';

import { useState, useEffect } from 'react';
import { Users, TrendingUp, Database, AlertTriangle, Crown } from 'lucide-react';
import api from '@/lib/api';

export default function SubscriptionLimitsCard() {
    const [limits, setLimits] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchLimits();
    }, []);

    const fetchLimits = async () => {
        try {
            const response = await api.get('/subscriptions/my-limits');
            if (response.success && response.data) {
                setLimits(response.data);
            }
        } catch (error) {
            // No active subscription is expected in development/testing
            // Silently fail - limits card just won't show
        } finally {
            setLoading(false);
        }
    };

    if (loading || !limits) {
        return null;
    }

    const { plan, usage, limits: remaining } = limits;

    const getUsagePercentage = (current, max) => {
        return Math.round((current / max) * 100);
    };

    const getUsageColor = (percentage) => {
        if (percentage >= 90) return 'text-red-600 bg-red-50 border-red-200';
        if (percentage >= 75) return 'text-orange-600 bg-orange-50 border-orange-200';
        return 'text-blue-600 bg-blue-50 border-blue-200';
    };

    const leadsPercentage = getUsagePercentage(usage.leads, plan.maxLeads);
    const usersPercentage = getUsagePercentage(usage.users, plan.maxUsers);
    const storagePercentage = getUsagePercentage(usage.storage, plan.maxStorage);

    return (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <Crown className="w-5 h-5 text-yellow-500" />
                    <h3 className="text-lg font-semibold text-gray-900">{plan.name} Plan</h3>
                </div>
            </div>

            <div className="space-y-4">
                {/* Leads Usage */}
                <div>
                    <div className="flex justify-between items-center mb-2">
                        <div className="flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-green-500" />
                            <span className="text-sm font-medium text-gray-700">Leads</span>
                        </div>
                        <span className="text-sm text-gray-600">
                            {usage.leads.toLocaleString()} / {plan.maxLeads.toLocaleString()}
                        </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                            className={`h-2 rounded-full transition-all ${leadsPercentage >= 90 ? 'bg-red-500' :
                                leadsPercentage >= 75 ? 'bg-orange-500' : 'bg-green-500'
                                }`}
                            style={{ width: `${Math.min(leadsPercentage, 100)}%` }}
                        ></div>
                    </div>
                    {leadsPercentage >= 90 && (
                        <div className="flex items-center gap-1 mt-1 text-xs text-red-600">
                            <AlertTriangle className="w-3 h-3" />
                            <span>Approaching limit - Consider upgrading</span>
                        </div>
                    )}
                </div>

                {/* Users Usage */}
                <div>
                    <div className="flex justify-between items-center mb-2">
                        <div className="flex items-center gap-2">
                            <Users className="w-4 h-4 text-blue-500" />
                            <span className="text-sm font-medium text-gray-700">Users</span>
                        </div>
                        <span className="text-sm text-gray-600">
                            {usage.users} / {plan.maxUsers}
                        </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                            className={`h-2 rounded-full transition-all ${usersPercentage >= 90 ? 'bg-red-500' :
                                usersPercentage >= 75 ? 'bg-orange-500' : 'bg-blue-500'
                                }`}
                            style={{ width: `${Math.min(usersPercentage, 100)}%` }}
                        ></div>
                    </div>
                    {usersPercentage >= 90 && (
                        <div className="flex items-center gap-1 mt-1 text-xs text-red-600">
                            <AlertTriangle className="w-3 h-3" />
                            <span>User limit almost reached</span>
                        </div>
                    )}
                </div>

                {/* Storage Usage */}
                <div>
                    <div className="flex justify-between items-center mb-2">
                        <div className="flex items-center gap-2">
                            <Database className="w-4 h-4 text-purple-500" />
                            <span className="text-sm font-medium text-gray-700">Storage</span>
                        </div>
                        <span className="text-sm text-gray-600">
                            {usage.storage} MB / {plan.maxStorage} MB
                        </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                            className={`h-2 rounded-full transition-all ${storagePercentage >= 90 ? 'bg-red-500' :
                                storagePercentage >= 75 ? 'bg-orange-500' : 'bg-purple-500'
                                }`}
                            style={{ width: `${Math.min(storagePercentage, 100)}%` }}
                        ></div>
                    </div>
                </div>
            </div>

            {(leadsPercentage >= 75 || usersPercentage >= 75 || storagePercentage >= 75) && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                    <button className="w-full px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors">
                        Upgrade Plan
                    </button>
                </div>
            )}
        </div>
    );
}
