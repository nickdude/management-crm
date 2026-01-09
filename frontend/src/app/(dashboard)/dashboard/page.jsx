"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    AlertTriangle,
    BarChart3,
    CheckCircle,
    Crown,
    FileText,
    Gauge,
    Layers,
    Package,
    Rocket,
    Shield,
    ShoppingCart,
    Sparkles,
    Target,
    TrendingUp,
    Users,
    Users2,
    Zap
} from "lucide-react";
import SubscriptionLimitsCard from "@/components/SubscriptionLimitsCard";
import api from "@/lib/api";

const formatNumber = (value) => {
    if (value === null || value === undefined) return "-";
    if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
    return value.toLocaleString();
};

const formatCurrency = (value) => {
    if (value === null || value === undefined) return "-";
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
};

const StatCard = ({ title, value, hint, icon: Icon, accent = "blue" }) => {
    const palette = {
        blue: "bg-blue-50 text-blue-700",
        green: "bg-green-50 text-green-700",
        purple: "bg-purple-50 text-purple-700",
        orange: "bg-orange-50 text-orange-700",
        slate: "bg-slate-50 text-slate-700",
    };

    return (
        <Card className="border-none shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
                <span className={`p-2 rounded-lg ${palette[accent]}`}>
                    <Icon className="w-4 h-4" />
                </span>
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-semibold text-slate-900">{value}</div>
                {hint && <p className="text-xs text-muted-foreground mt-1">{hint}</p>}
            </CardContent>
        </Card>
    );
};

const QuickAction = ({ title, description, icon: Icon, onClick, tone = "blue" }) => {
    const colors = {
        blue: "bg-blue-50 text-blue-700",
        green: "bg-emerald-50 text-emerald-700",
        purple: "bg-purple-50 text-purple-700",
        orange: "bg-amber-50 text-amber-700",
        pink: "bg-pink-50 text-pink-700",
    };

    return (
        <button
            onClick={onClick}
            className="group flex items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
        >
            <span className={`rounded-lg p-2 ${colors[tone]}`}>
                <Icon className="h-5 w-5" />
            </span>
            <span className="space-y-1">
                <p className="font-semibold text-slate-900 group-hover:text-slate-700">{title}</p>
                <p className="text-xs text-muted-foreground leading-snug">{description}</p>
            </span>
        </button>
    );
};

export default function DashboardPage() {
    const { user } = useAuth();
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [tenantData, setTenantData] = useState({
        leads: null,
        leadSources: [],
        opportunities: null,
        oppStages: [],
        tasks: null,
        finance: null,
    });
    const [superData, setSuperData] = useState({
        tenants: [],
        totalTenants: 0,
        activeTenants: 0,
        trialTenants: 0,
        plans: [],
    });

    const isSuperAdmin = user?.role === "SUPER_ADMIN";
    const isAdmin = user?.role === "ADMIN" || user?.role === "MANAGER";

    useEffect(() => {
        if (!user?.role) return;
        const load = async () => {
            setLoading(true);
            setError("");
            try {
                if (isSuperAdmin) {
                    const [tenantsRes, activeRes, trialRes, plansRes] = await Promise.all([
                        api.get("/subscriptions/tenants?limit=5"),
                        api.get("/subscriptions/tenants?limit=1&status=ACTIVE"),
                        api.get("/subscriptions/tenants?limit=1&status=TRIAL"),
                        api.get("/subscriptions/plans"),
                    ]);

                    setSuperData({
                        tenants: tenantsRes?.data?.tenants || tenantsRes?.tenants || [],
                        totalTenants: tenantsRes?.data?.pagination?.totalCount || tenantsRes?.pagination?.totalCount || 0,
                        activeTenants: activeRes?.data?.pagination?.totalCount || activeRes?.pagination?.totalCount || 0,
                        trialTenants: trialRes?.data?.pagination?.totalCount || trialRes?.pagination?.totalCount || 0,
                        plans: plansRes?.data?.plans || plansRes?.plans || [],
                    });
                } else {
                    const [leadRes, oppRes, taskRes, txnRes] = await Promise.all([
                        api.get("/leads/stats"),
                        api.get("/opportunities/stats"),
                        api.get("/tasks/stats"),
                        api.get("/transactions/summary"),
                    ]);

                    setTenantData({
                        leads: leadRes?.data?.stats || leadRes?.stats || null,
                        leadSources: leadRes?.data?.sourceStats || leadRes?.sourceStats || [],
                        opportunities: oppRes?.data?.stats || oppRes?.stats || null,
                        oppStages: oppRes?.data?.stageStats || oppRes?.stageStats || [],
                        tasks: taskRes?.data?.stats || taskRes?.stats || null,
                        finance: txnRes?.data || txnRes || null,
                    });
                }
            } catch (err) {
                setError(err.message || "Failed to load dashboard");
            } finally {
                setLoading(false);
            }
        };

        load();
    }, [user?.role, isSuperAdmin]);

    const quickActions = useMemo(() => {
        if (isSuperAdmin) {
            return [
                { title: "Manage Tenants", description: "Approve, activate, extend subscriptions", icon: Users2, href: "/superadmin/tenants", tone: "blue" },
                { title: "Curate Plans", description: "Create or tweak pricing and limits", icon: Layers, href: "/superadmin/plans", tone: "purple" },
                { title: "Add New Plan", description: "Spin up a tailored offering", icon: Sparkles, href: "/superadmin/plans?create=true", tone: "orange" },
            ];
        }

        return [
            { title: "Add Lead", description: "Capture a new lead instantly", icon: Users, href: "/leads/new", tone: "blue" },
            { title: "Log Opportunity", description: "Move a lead into pipeline", icon: Target, href: "/opportunities/new", tone: "green" },
            { title: "Create Quotation", description: "Send a polished proposal", icon: FileText, href: "/quotations/new", tone: "purple" },
            { title: "Add Customer", description: "Create an account profile", icon: Users2, href: "/customers/new", tone: "orange" },
            { title: "Add Product", description: "Stock a new item", icon: Package, href: "/products/new", tone: "pink" },
            { title: "Schedule Task", description: "Assign work to yourself or team", icon: CheckCircle, href: "/tasks/new", tone: "green" },
        ];
    }, [isSuperAdmin]);

    const superSummary = [
        { title: "Total Tenants", value: formatNumber(superData.totalTenants), hint: "All organizations onboarded", icon: Users2, accent: "blue" },
        { title: "Active", value: formatNumber(superData.activeTenants), hint: "Live and billing", icon: Gauge, accent: "green" },
        { title: "In Trial", value: formatNumber(superData.trialTenants), hint: "Trial or pending", icon: Zap, accent: "orange" },
        { title: "Plans", value: formatNumber(superData.plans.length), hint: "Available price books", icon: Layers, accent: "purple" },
    ];

    const tenantSummary = useMemo(() => {
        const leads = tenantData.leads || {};
        const opps = tenantData.opportunities || {};
        const tasks = tenantData.tasks || {};
        const finance = tenantData.finance || {};
        return [
            { title: "Leads", value: formatNumber(leads.total || 0), hint: `${formatNumber(leads.new || 0)} new, ${formatNumber(leads.won || 0)} won`, icon: Users, accent: "blue" },
            { title: "Conversion", value: `${leads.conversionRate || 0}%`, hint: "Win rate across all leads", icon: TrendingUp, accent: "green" },
            { title: "Pipeline", value: formatCurrency(opps.totalValue || 0), hint: `${formatNumber(opps.total || 0)} opportunities`, icon: Target, accent: "purple" },
            { title: "Tasks", value: formatNumber(tasks.total || 0), hint: `${formatNumber(tasks.DONE || 0)} closed today?`, icon: CheckCircle, accent: "orange" },
            { title: "Profit", value: finance.profit !== undefined ? formatCurrency(finance.profit) : "-", hint: finance.profitMargin ? `${finance.profitMargin}% margin` : "Based on transactions", icon: BarChart3, accent: "slate" },
        ];
    }, [tenantData]);

    const heroCopy = isSuperAdmin
        ? {
            title: "Platform control center",
            subtitle: "Activate tenants, tune plans, and keep uptime high.",
            badge: "Super Admin",
        }
        : {
            title: isAdmin ? "Revenue and pipeline" : "Your workboard",
            subtitle: isAdmin ? "Stay on top of leads, quotes, tasks, and cash." : "Focus on assigned tasks, leads, and follow-ups.",
            badge: user?.role || "",
        };

    return (
        <div className="space-y-6">
            <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 p-6 text-white shadow-xl">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div className="space-y-2">
                        <div className="flex items-center gap-3">
                            <Badge className="bg-white/10 text-white border-white/20">{heroCopy.badge}</Badge>
                            {user?.tenant?.name && !isSuperAdmin && (
                                <Badge variant="secondary" className="bg-emerald-100 text-emerald-900 border-emerald-100">
                                    {user?.tenant?.name}
                                </Badge>
                            )}
                        </div>
                        <h1 className="text-3xl font-semibold tracking-tight">{heroCopy.title}</h1>
                        <p className="text-sm text-slate-200">{heroCopy.subtitle}</p>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-slate-200">
                        <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2">
                            <Crown className="h-4 w-4 text-amber-300" />
                            <span>{user?.firstName} {user?.lastName}</span>
                        </div>
                        {!isSuperAdmin && (
                            <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2">
                                <Shield className="h-4 w-4 text-blue-200" />
                                <span className="capitalize">{user?.tenant?.plan || "Plan"}</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {loading && (
                <Card className="border-dashed">
                    <CardContent className="py-10 text-center text-sm text-muted-foreground">Loading dashboard...</CardContent>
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

            {!loading && !isSuperAdmin && (
                <>
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
                        {tenantSummary.map((card) => (
                            <StatCard key={card.title} {...card} />
                        ))}
                    </div>

                    <div className="grid gap-4 lg:grid-cols-3">
                        <Card className="lg:col-span-2">
                            <CardHeader className="flex items-center justify-between">
                                <div>
                                    <CardTitle>Lead & Opportunity Snapshot</CardTitle>
                                    <p className="text-sm text-muted-foreground">Conversion pulse across your funnel</p>
                                </div>
                                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Live</Badge>
                            </CardHeader>
                            <CardContent className="grid gap-4 md:grid-cols-2">
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <Users className="h-4 w-4" /> Total leads
                                        </div>
                                        <span className="font-semibold text-slate-900">{formatNumber(tenantData.leads?.total || 0)}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-muted-foreground">New</span>
                                        <span className="font-medium">{formatNumber(tenantData.leads?.new || 0)}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-muted-foreground">Qualified</span>
                                        <span className="font-medium">{formatNumber(tenantData.leads?.qualified || 0)}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-muted-foreground">Won</span>
                                        <span className="font-medium text-emerald-700">{formatNumber(tenantData.leads?.won || 0)}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-muted-foreground">Conversion rate</span>
                                        <span className="font-medium text-blue-700">{tenantData.leads?.conversionRate || 0}%</span>
                                    </div>
                                </div>

                                <div className="space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
                                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                                        <Target className="h-4 w-4 text-purple-600" /> Pipeline value
                                    </div>
                                    <div className="text-2xl font-semibold text-slate-900">{formatCurrency(tenantData.opportunities?.totalValue || 0)}</div>
                                    <p className="text-xs text-muted-foreground">{formatNumber(tenantData.opportunities?.total || 0)} open opportunities</p>
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-muted-foreground">Won</span>
                                        <span className="font-medium text-emerald-700">{formatCurrency(tenantData.opportunities?.closedWonValue || 0)}</span>
                                    </div>
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-muted-foreground">Win rate</span>
                                        <span className="font-medium text-blue-700">{tenantData.opportunities?.winRate || 0}%</span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Tasks at a glance</CardTitle>
                                <p className="text-sm text-muted-foreground">TODAY board status</p>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {['TODO', 'IN_PROGRESS', 'REVIEW', 'BLOCKED', 'DONE'].map((status) => {
                                    const total = tenantData.tasks?.total || 0;
                                    const count = tenantData.tasks?.[status] || 0;
                                    const percent = total ? Math.round((count / total) * 100) : 0;
                                    return (
                                        <div key={status} className="space-y-1">
                                            <div className="flex items-center justify-between text-xs uppercase tracking-wide text-muted-foreground">
                                                <span>{status.replace('_', ' ')}</span>
                                                <span className="font-semibold text-slate-900">{count}</span>
                                            </div>
                                            <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
                                                <div
                                                    className={`h-full rounded-full ${status === 'DONE' ? 'bg-emerald-500' : status === 'BLOCKED' ? 'bg-red-500' : 'bg-blue-500'}`}
                                                    style={{ width: `${Math.min(percent, 100)}%` }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </CardContent>
                        </Card>
                    </div>

                    <div className="grid gap-4 lg:grid-cols-3">
                        <Card className="lg:col-span-2">
                            <CardHeader className="flex items-center justify-between">
                                <div>
                                    <CardTitle>Quick actions</CardTitle>
                                    <p className="text-sm text-muted-foreground">Jump to the most-used flows</p>
                                </div>
                                <Button variant="outline" size="sm" onClick={() => router.push('/tasks/kanban')}>
                                    View board
                                </Button>
                            </CardHeader>
                            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {quickActions.map((action) => (
                                    <QuickAction
                                        key={action.title}
                                        {...action}
                                        onClick={() => router.push(action.href)}
                                    />
                                ))}
                            </CardContent>
                        </Card>

                        <div className="space-y-4">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Finance pulse</CardTitle>
                                    <p className="text-sm text-muted-foreground">Income vs expense</p>
                                </CardHeader>
                                <CardContent className="space-y-2">
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-muted-foreground">Income</span>
                                        <span className="font-semibold text-emerald-700">{formatCurrency(tenantData.finance?.totalIncome || 0)}</span>
                                    </div>
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-muted-foreground">Expense</span>
                                        <span className="font-semibold text-red-600">{formatCurrency(tenantData.finance?.totalExpense || 0)}</span>
                                    </div>
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-muted-foreground">Profit</span>
                                        <span className="font-semibold">{tenantData.finance?.profit !== undefined ? formatCurrency(tenantData.finance?.profit) : '-'}</span>
                                    </div>
                                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                                        <span>Margin</span>
                                        <span>{tenantData.finance?.profitMargin ? `${tenantData.finance.profitMargin}%` : '-'}</span>
                                    </div>
                                </CardContent>
                            </Card>

                            {user?.role !== 'SUPER_ADMIN' && <SubscriptionLimitsCard />}
                        </div>
                    </div>
                </>
            )}

            {!loading && isSuperAdmin && (
                <>
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                        {superSummary.map((card) => (
                            <StatCard key={card.title} {...card} />
                        ))}
                    </div>

                    <div className="grid gap-4 lg:grid-cols-3">
                        <Card className="lg:col-span-2">
                            <CardHeader className="flex items-center justify-between">
                                <div>
                                    <CardTitle>Latest tenants</CardTitle>
                                    <p className="text-sm text-muted-foreground">Recent organizations with usage glimpse</p>
                                </div>
                                <Button variant="outline" size="sm" onClick={() => router.push('/superadmin/tenants')}>
                                    View all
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
                                                <td className="py-2 text-sm capitalize">{tenant.subscriptionPlan?.name || '—'}</td>
                                                <td className="py-2">
                                                    <Badge variant="outline" className={tenant.subscriptionStatus === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-amber-50 text-amber-700 border-amber-100'}>
                                                        {tenant.subscriptionStatus || 'PENDING'}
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

                        <Card>
                            <CardHeader className="flex items-center justify-between">
                                <div>
                                    <CardTitle>Superadmin shortcuts</CardTitle>
                                    <p className="text-sm text-muted-foreground">High-velocity controls</p>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {quickActions.map((action) => (
                                    <QuickAction
                                        key={action.title}
                                        {...action}
                                        onClick={() => router.push(action.href)}
                                    />
                                ))}
                            </CardContent>
                        </Card>
                    </div>

                    <Card>
                        <CardHeader className="flex items-center justify-between">
                            <div>
                                <CardTitle>Plan lineup</CardTitle>
                                <p className="text-sm text-muted-foreground">Active plans with price points</p>
                            </div>
                            <Button size="sm" onClick={() => router.push('/superadmin/plans')}>Manage plans</Button>
                        </CardHeader>
                        <CardContent className="grid gap-3 md:grid-cols-3">
                            {superData.plans.map((plan) => (
                                <div key={plan.id} className="rounded-xl border border-gray-200 bg-gray-50 p-4 shadow-sm">
                                    <div className="flex items-center justify-between">
                                        <div className="text-sm font-semibold text-slate-900">{plan.name}</div>
                                        {plan.isActive ? (
                                            <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-100">Active</Badge>
                                        ) : (
                                            <Badge variant="outline" className="bg-gray-100 text-gray-700 border-gray-200">Draft</Badge>
                                        )}
                                    </div>
                                    <div className="mt-2 text-lg font-semibold text-slate-900">{formatCurrency(plan.price || 0)} / {plan.billingCycle}</div>
                                    <p className="text-xs text-muted-foreground mt-1">{formatNumber(plan.maxUsers || 0)} users • {formatNumber(plan.maxLeads || 0)} leads</p>
                                </div>
                            ))}
                            {!superData.plans.length && (
                                <div className="text-sm text-muted-foreground">No plans available.</div>
                            )}
                        </CardContent>
                    </Card>
                </>
            )}

            {!loading && !error && (
                <div className="text-xs text-muted-foreground">
                    Need a different metric on the dashboard? <Link href="/settings" className="text-blue-600 underline">Tell us</Link>
                </div>
            )}
        </div>
    );
}
