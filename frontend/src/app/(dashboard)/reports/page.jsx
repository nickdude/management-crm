"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, BarChart3, CheckCircle, Gauge, Layers, PieChart, Target, TrendingUp, Users, Users2, Zap } from "lucide-react";
import api from "@/lib/api";

const formatNumber = (v) => {
    if (v === null || v === undefined) return "-";
    if (v >= 1000000) return `${(v / 1000000).toFixed(1)}M`;
    if (v >= 1000) return `${(v / 1000).toFixed(1)}K`;
    return v.toLocaleString();
};

const formatCurrency = (v) => {
    if (v === null || v === undefined) return "-";
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(v);
};

const getToken = () => {
    if (typeof window === 'undefined') return '';
    return sessionStorage.getItem('accessToken') || '';
};

const getTenantId = () => {
    if (typeof window === 'undefined') return process.env.NEXT_PUBLIC_TENANT_ID || 'default';
    return sessionStorage.getItem('tenantId') || process.env.NEXT_PUBLIC_TENANT_ID || 'default';
};

const BarRow = ({ label, value, percent, color = "bg-blue-500" }) => (
    <div className="space-y-1">
        <div className="flex justify-between text-xs text-muted-foreground">
            <span>{label}</span>
            <span className="font-semibold text-slate-900">{value}</span>
        </div>
        <div className="h-2 w-full rounded-full bg-gray-200 overflow-hidden">
            <div className={`h-full ${color}`} style={{ width: `${Math.min(percent, 100)}%` }} />
        </div>
    </div>
);

export default function ReportsPage() {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [leadStats, setLeadStats] = useState(null);
    const [leadSources, setLeadSources] = useState([]);
    const [oppStats, setOppStats] = useState(null);
    const [oppStages, setOppStages] = useState([]);
    const [taskStats, setTaskStats] = useState(null);
    const [finance, setFinance] = useState(null);
    const [downloading, setDownloading] = useState('');

    const [superData, setSuperData] = useState({ tenants: [], plans: [], totals: { all: 0, active: 0, trial: 0 } });

    const isSuperAdmin = user?.role === "SUPER_ADMIN";

    useEffect(() => {
        if (!user?.role) return;
        const fetchData = async () => {
            setLoading(true);
            setError("");
            try {
                if (isSuperAdmin) {
                    const [tenantsRes, activeRes, trialRes, plansRes] = await Promise.all([
                        api.get("/subscriptions/tenants?limit=100"),
                        api.get("/subscriptions/tenants?limit=1&status=ACTIVE"),
                        api.get("/subscriptions/tenants?limit=1&status=TRIAL"),
                        api.get("/subscriptions/plans"),
                    ]);
                    setSuperData({
                        tenants: tenantsRes?.data?.tenants || tenantsRes?.tenants || [],
                        plans: plansRes?.data?.plans || plansRes?.plans || [],
                        totals: {
                            all: tenantsRes?.data?.pagination?.totalCount || tenantsRes?.pagination?.totalCount || 0,
                            active: activeRes?.data?.pagination?.totalCount || activeRes?.pagination?.totalCount || 0,
                            trial: trialRes?.data?.pagination?.totalCount || trialRes?.pagination?.totalCount || 0,
                        },
                    });
                } else {
                    const [leadRes, oppRes, taskRes, txnRes] = await Promise.all([
                        api.get("/leads/stats"),
                        api.get("/opportunities/stats"),
                        api.get("/tasks/stats"),
                        api.get("/transactions/summary"),
                    ]);
                    setLeadStats(leadRes?.data?.stats || leadRes?.stats || null);
                    setLeadSources(leadRes?.data?.sourceStats || leadRes?.sourceStats || []);
                    setOppStats(oppRes?.data?.stats || oppRes?.stats || null);
                    setOppStages(oppRes?.data?.stageStats || oppRes?.stageStats || []);
                    setTaskStats(taskRes?.data?.stats || taskRes?.stats || null);
                    setFinance(txnRes?.data || txnRes || null);
                }
            } catch (err) {
                setError(err.message || "Failed to load reports");
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [user?.role, isSuperAdmin]);

    const downloadCsv = async (path, filename) => {
        try {
            setDownloading(filename);
            const token = getToken();
            const tenantId = getTenantId();
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1'}${path}`, {
                headers: {
                    Authorization: token ? `Bearer ${token}` : '',
                    'X-Tenant-ID': tenantId,
                },
            });
            if (!res.ok) throw new Error(`Download failed (${res.status})`);
            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            setError(err.message || 'Download failed');
        } finally {
            setDownloading('');
        }
    };

    const superMetrics = useMemo(() => {
        if (!isSuperAdmin) return [];
        const totalUsers = (superData.tenants || []).reduce((sum, t) => sum + (t._count?.users || 0), 0);
        const totalLeads = (superData.tenants || []).reduce((sum, t) => sum + (t._count?.leads || 0), 0);
        return [
            { title: "Tenants", value: formatNumber(superData.totals.all), hint: "All organizations", icon: Users2, color: "bg-blue-50 text-blue-700" },
            { title: "Active", value: formatNumber(superData.totals.active), hint: "Billing or live", icon: Gauge, color: "bg-emerald-50 text-emerald-700" },
            { title: "Trials", value: formatNumber(superData.totals.trial), hint: "Trial or pending", icon: Zap, color: "bg-amber-50 text-amber-700" },
            { title: "Users", value: formatNumber(totalUsers), hint: "Across tenants", icon: Users, color: "bg-purple-50 text-purple-700" },
            { title: "Leads", value: formatNumber(totalLeads), hint: "Across tenants", icon: TrendingUp, color: "bg-orange-50 text-orange-700" },
            { title: "Plans", value: formatNumber(superData.plans.length), hint: "Available SKUs", icon: Layers, color: "bg-slate-50 text-slate-700" },
        ];
    }, [superData, isSuperAdmin]);

    const stageBars = useMemo(() => {
        const total = (oppStages || []).reduce((sum, s) => sum + (s._count?.stage || s._count?.id || s._count?.amount || 0), 0);
        return (oppStages || []).map((s) => {
            const count = s._count?.stage || s._count || 0;
            return {
                label: s.stage || s.name || "Stage",
                count,
                percent: total ? Math.round((count / total) * 100) : 0,
            };
        });
    }, [oppStages]);

    const sourceBars = useMemo(() => {
        const total = (leadSources || []).reduce((sum, s) => sum + (s._count || 0), 0);
        return (leadSources || []).map((s) => ({
            label: s.source || "Unknown",
            count: s._count || 0,
            percent: total ? Math.round(((s._count || 0) / total) * 100) : 0,
        }));
    }, [leadSources]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Badge variant="outline" className="bg-slate-50">Reports</Badge>
                    <span>Insights tailored to your role</span>
                </div>
                <h1 className="text-3xl font-semibold tracking-tight">Reporting</h1>
                <p className="text-sm text-muted-foreground">
                    {isSuperAdmin ? "Platform-level tenant, plan, and usage snapshots." : "Pipeline, tasks, and finance health for your org."}
                </p>
            </div>

            {loading && (
                <Card className="border-dashed">
                    <CardContent className="py-10 text-center text-sm text-muted-foreground">Loading reports...</CardContent>
                </Card>
            )}

            {error && !loading && (
                <Card className="border-red-200 bg-red-50">
                    <CardContent className="py-3 text-sm text-red-700 flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4" />
                        {error}
                    </CardContent>
                </Card>
            )}

            {!loading && isSuperAdmin && (
                <>
                    <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
                        {superMetrics.map((m) => (
                            <Card key={m.title} className="shadow-sm border-none">
                                <CardHeader className="flex items-center justify-between pb-2">
                                    <CardTitle className="text-sm text-muted-foreground">{m.title}</CardTitle>
                                    <span className={`rounded-lg px-2 py-1 text-xs font-medium ${m.color}`}>{m.hint}</span>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-semibold text-slate-900">{m.value}</div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>

                    <Card>
                        <CardHeader className="flex items-center justify-between">
                            <div>
                                <CardTitle>Tenant snapshot</CardTitle>
                                <p className="text-sm text-muted-foreground">Recent tenants with counts</p>
                            </div>
                            <Button variant="outline" size="sm" asChild>
                                <Link href="/superadmin/tenants">Manage tenants</Link>
                            </Button>
                        </CardHeader>
                        <CardContent className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="text-left text-muted-foreground border-b">
                                        <th className="py-2 font-medium">Tenant</th>
                                        <th className="py-2 font-medium">Plan</th>
                                        <th className="py-2 font-medium">Status</th>
                                        <th className="py-2 font-medium">Users</th>
                                        <th className="py-2 font-medium">Leads</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {superData.tenants.map((tenant) => (
                                        <tr key={tenant.id} className="border-b last:border-0">
                                            <td className="py-2">
                                                <div className="font-semibold text-slate-900">{tenant.name}</div>
                                                <div className="text-xs text-muted-foreground">{tenant.slug}</div>
                                            </td>
                                            <td className="py-2 text-sm capitalize">{tenant.subscriptionPlan?.name || "—"}</td>
                                            <td className="py-2">
                                                <Badge variant="outline" className={tenant.subscriptionStatus === "ACTIVE" ? "bg-emerald-50 text-emerald-700 border-emerald-100" : "bg-amber-50 text-amber-700 border-amber-100"}>
                                                    {tenant.subscriptionStatus || "PENDING"}
                                                </Badge>
                                            </td>
                                            <td className="py-2 text-sm">{formatNumber(tenant._count?.users || 0)}</td>
                                            <td className="py-2 text-sm">{formatNumber(tenant._count?.leads || 0)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {!superData.tenants.length && (
                                <div className="py-8 text-center text-sm text-muted-foreground">No tenants to display</div>
                            )}
                        </CardContent>
                    </Card>
                </>
            )}

            {!loading && isSuperAdmin && (
                <>
                    <div className="flex justify-between items-center">
                        <div>
                            <h2 className="text-2xl font-bold">Reports & Exports</h2>
                            <p className="text-gray-600 mt-1">Download detailed CSV reports for all platform data</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Layers className="h-5 w-5 text-blue-500" />
                                    Leads Report
                                </CardTitle>
                                <p className="text-sm text-muted-foreground mt-1">Export all leads data</p>
                            </CardHeader>
                            <CardContent>
                                <Button
                                    className="w-full"
                                    onClick={() => downloadCsv('/reports/leads.csv', 'leads.csv')}
                                    disabled={!!downloading}
                                >
                                    {downloading === 'leads.csv' ? 'Downloading...' : 'Download CSV'}
                                </Button>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Target className="h-5 w-5 text-green-500" />
                                    Opportunities Report
                                </CardTitle>
                                <p className="text-sm text-muted-foreground mt-1">Export all opportunities data</p>
                            </CardHeader>
                            <CardContent>
                                <Button
                                    className="w-full"
                                    onClick={() => downloadCsv('/reports/opportunities.csv', 'opportunities.csv')}
                                    disabled={!!downloading}
                                >
                                    {downloading === 'opportunities.csv' ? 'Downloading...' : 'Download CSV'}
                                </Button>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <CheckCircle className="h-5 w-5 text-purple-500" />
                                    Tasks Report
                                </CardTitle>
                                <p className="text-sm text-muted-foreground mt-1">Export all tasks data</p>
                            </CardHeader>
                            <CardContent>
                                <Button
                                    className="w-full"
                                    onClick={() => downloadCsv('/reports/tasks.csv', 'tasks.csv')}
                                    disabled={!!downloading}
                                >
                                    {downloading === 'tasks.csv' ? 'Downloading...' : 'Download CSV'}
                                </Button>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <TrendingUp className="h-5 w-5 text-orange-500" />
                                    Finance Report
                                </CardTitle>
                                <p className="text-sm text-muted-foreground mt-1">Export financial transactions</p>
                            </CardHeader>
                            <CardContent>
                                <Button
                                    className="w-full"
                                    onClick={() => downloadCsv('/reports/finance.csv', 'finance.csv')}
                                    disabled={!!downloading}
                                >
                                    {downloading === 'finance.csv' ? 'Downloading...' : 'Download CSV'}
                                </Button>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Users className="h-5 w-5 text-red-500" />
                                    Staff Performance Report
                                </CardTitle>
                                <p className="text-sm text-muted-foreground mt-1">Export staff performance metrics</p>
                            </CardHeader>
                            <CardContent>
                                <Button
                                    className="w-full"
                                    onClick={() => downloadCsv('/reports/staff-performance.csv', 'staff-performance.csv')}
                                    disabled={!!downloading}
                                >
                                    {downloading === 'staff-performance.csv' ? 'Downloading...' : 'Download CSV'}
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                </>
            )}

            {!loading && !isSuperAdmin && (
                <>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        <Card className="shadow-sm border-none">
                            <CardHeader className="flex items-center justify-between pb-2">
                                <CardTitle className="text-sm text-muted-foreground">Leads</CardTitle>
                                <Badge variant="outline">Funnel</Badge>
                            </CardHeader>
                            <CardContent className="space-y-1">
                                <div className="text-2xl font-semibold text-slate-900">{formatNumber(leadStats?.total || 0)}</div>
                                <p className="text-xs text-muted-foreground">{formatNumber(leadStats?.new || 0)} new • {formatNumber(leadStats?.won || 0)} won</p>
                            </CardContent>
                        </Card>
                        <Card className="shadow-sm border-none">
                            <CardHeader className="flex items-center justify-between pb-2">
                                <CardTitle className="text-sm text-muted-foreground">Conversion</CardTitle>
                                <Badge variant="outline">Rate</Badge>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-semibold text-emerald-700">{leadStats?.conversionRate || 0}%</div>
                                <p className="text-xs text-muted-foreground">Lead to win</p>
                            </CardContent>
                        </Card>
                        <Card className="shadow-sm border-none">
                            <CardHeader className="flex items-center justify-between pb-2">
                                <CardTitle className="text-sm text-muted-foreground">Pipeline value</CardTitle>
                                <Badge variant="outline">Opportunities</Badge>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-semibold text-slate-900">{formatCurrency(oppStats?.totalValue || 0)}</div>
                                <p className="text-xs text-muted-foreground">{formatNumber(oppStats?.total || 0)} open opps</p>
                            </CardContent>
                        </Card>
                        <Card className="shadow-sm border-none">
                            <CardHeader className="flex items-center justify-between pb-2">
                                <CardTitle className="text-sm text-muted-foreground">Profit</CardTitle>
                                <Badge variant="outline">Finance</Badge>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-semibold text-slate-900">{finance?.profit !== undefined ? formatCurrency(finance?.profit) : "-"}</div>
                                <p className="text-xs text-muted-foreground">Margin {finance?.profitMargin ? `${finance.profitMargin}%` : "n/a"}</p>
                            </CardContent>
                        </Card>
                    </div>

                    <div className="grid gap-4 lg:grid-cols-2">
                        <Card>
                            <CardHeader className="flex items-center justify-between">
                                <div>
                                    <CardTitle>Lead sources</CardTitle>
                                    <p className="text-sm text-muted-foreground">Top channels</p>
                                </div>
                                <PieChart className="h-5 w-5 text-blue-600" />
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {sourceBars.map((s) => (
                                    <BarRow key={s.label} label={s.label} value={formatNumber(s.count)} percent={s.percent} color="bg-blue-500" />
                                ))}
                                {!sourceBars.length && <p className="text-sm text-muted-foreground">No source data yet.</p>}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="flex items-center justify-between">
                                <div>
                                    <CardTitle>Opportunity stages</CardTitle>
                                    <p className="text-sm text-muted-foreground">Pipeline distribution</p>
                                </div>
                                <Target className="h-5 w-5 text-purple-600" />
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {stageBars.map((s) => (
                                    <BarRow key={s.label} label={s.label} value={formatNumber(s.count)} percent={s.percent} color="bg-purple-500" />
                                ))}
                                {!stageBars.length && <p className="text-sm text-muted-foreground">No opportunity data yet.</p>}
                            </CardContent>
                        </Card>
                    </div>

                    <div className="grid gap-4 lg:grid-cols-2">
                        <Card>
                            <CardHeader className="flex items-center justify-between">
                                <div>
                                    <CardTitle>Task completion</CardTitle>
                                    <p className="text-sm text-muted-foreground">Board status mix</p>
                                </div>
                                <CheckCircle className="h-5 w-5 text-emerald-600" />
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {['TODO', 'IN_PROGRESS', 'REVIEW', 'BLOCKED', 'DONE'].map((status) => {
                                    const total = taskStats?.total || 0;
                                    const count = taskStats?.[status] || 0;
                                    const percent = total ? Math.round((count / total) * 100) : 0;
                                    return (
                                        <BarRow
                                            key={status}
                                            label={status.replace('_', ' ')}
                                            value={formatNumber(count)}
                                            percent={percent}
                                            color={status === 'DONE' ? 'bg-emerald-500' : status === 'BLOCKED' ? 'bg-red-500' : 'bg-blue-500'}
                                        />
                                    );
                                })}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="flex items-center justify-between">
                                <div>
                                    <CardTitle>Finance summary</CardTitle>
                                    <p className="text-sm text-muted-foreground">Income vs expense</p>
                                </div>
                                <BarChart3 className="h-5 w-5 text-slate-600" />
                            </CardHeader>
                            <CardContent className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Income</span>
                                    <span className="font-semibold text-emerald-700">{formatCurrency(finance?.totalIncome || 0)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Expense</span>
                                    <span className="font-semibold text-red-600">{formatCurrency(finance?.totalExpense || 0)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Profit</span>
                                    <span className="font-semibold">{finance?.profit !== undefined ? formatCurrency(finance?.profit) : '-'}</span>
                                </div>
                                <div className="flex justify-between text-xs text-muted-foreground">
                                    <span>Margin</span>
                                    <span>{finance?.profitMargin ? `${finance.profitMargin}%` : '-'}</span>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    <Card>
                        <CardHeader className="flex items-center justify-between">
                            <div>
                                <CardTitle>Next steps</CardTitle>
                                <p className="text-sm text-muted-foreground">Act on what you see</p>
                            </div>
                        </CardHeader>
                        <CardContent className="flex flex-wrap gap-2">
                            <Button variant="outline" size="sm" asChild><Link href="/leads">View leads</Link></Button>
                            <Button variant="outline" size="sm" asChild><Link href="/opportunities">Pipeline</Link></Button>
                            <Button variant="outline" size="sm" asChild><Link href="/tasks/kanban">Task board</Link></Button>
                            <Button variant="outline" size="sm" asChild><Link href="/transactions">Transactions</Link></Button>
                            <Button variant="outline" size="sm" asChild><Link href="/quotations">Quotations</Link></Button>
                        </CardContent>
                    </Card>

                    <div className="flex justify-between items-center">
                        <div>
                            <h2 className="text-2xl font-bold">Download Reports</h2>
                            <p className="text-gray-600 mt-1">Export detailed CSV reports for your data</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Layers className="h-5 w-5 text-blue-500" />
                                    Leads Report
                                </CardTitle>
                                <p className="text-sm text-muted-foreground mt-1">Export all leads data</p>
                            </CardHeader>
                            <CardContent>
                                <Button
                                    className="w-full"
                                    onClick={() => downloadCsv('/reports/leads.csv', 'leads.csv')}
                                    disabled={!!downloading}
                                >
                                    {downloading === 'leads.csv' ? 'Downloading...' : 'Download CSV'}
                                </Button>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Target className="h-5 w-5 text-green-500" />
                                    Opportunities Report
                                </CardTitle>
                                <p className="text-sm text-muted-foreground mt-1">Export all opportunities data</p>
                            </CardHeader>
                            <CardContent>
                                <Button
                                    className="w-full"
                                    onClick={() => downloadCsv('/reports/opportunities.csv', 'opportunities.csv')}
                                    disabled={!!downloading}
                                >
                                    {downloading === 'opportunities.csv' ? 'Downloading...' : 'Download CSV'}
                                </Button>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <CheckCircle className="h-5 w-5 text-purple-500" />
                                    Tasks Report
                                </CardTitle>
                                <p className="text-sm text-muted-foreground mt-1">Export all tasks data</p>
                            </CardHeader>
                            <CardContent>
                                <Button
                                    className="w-full"
                                    onClick={() => downloadCsv('/reports/tasks.csv', 'tasks.csv')}
                                    disabled={!!downloading}
                                >
                                    {downloading === 'tasks.csv' ? 'Downloading...' : 'Download CSV'}
                                </Button>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <TrendingUp className="h-5 w-5 text-orange-500" />
                                    Finance Report
                                </CardTitle>
                                <p className="text-sm text-muted-foreground mt-1">Export financial transactions</p>
                            </CardHeader>
                            <CardContent>
                                <Button
                                    className="w-full"
                                    onClick={() => downloadCsv('/reports/finance.csv', 'finance.csv')}
                                    disabled={!!downloading}
                                >
                                    {downloading === 'finance.csv' ? 'Downloading...' : 'Download CSV'}
                                </Button>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Users className="h-5 w-5 text-red-500" />
                                    Staff Performance Report
                                </CardTitle>
                                <p className="text-sm text-muted-foreground mt-1">Export staff performance metrics</p>
                            </CardHeader>
                            <CardContent>
                                <Button
                                    className="w-full"
                                    onClick={() => downloadCsv('/reports/staff-performance.csv', 'staff-performance.csv')}
                                    disabled={!!downloading}
                                >
                                    {downloading === 'staff-performance.csv' ? 'Downloading...' : 'Download CSV'}
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                </>
            )}
        </div>
    );
}
