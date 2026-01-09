'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import { usePermissions } from '@/hooks/usePermissions';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, Eye, Edit, Trash2, TrendingUp, TrendingDown, DollarSign, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

const typeColors = {
    INCOME: 'bg-green-100 text-green-800',
    EXPENSE: 'bg-red-100 text-red-800',
};

const paymentStatusColors = {
    UNPAID: 'bg-yellow-100 text-yellow-800',
    PARTIAL: 'bg-blue-100 text-blue-800',
    PAID: 'bg-green-100 text-green-800',
    REFUNDED: 'bg-gray-100 text-gray-800',
};

export default function AccountsPage() {
    const router = useRouter();
    const { user } = useAuth();
    const { handleError } = useApiErrorHandler();
    const { hasPermission, hasAnyPermission } = usePermissions();
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState('ALL');
    const [categoryFilter, setCategoryFilter] = useState('ALL');
    const [paymentStatusFilter, setPaymentStatusFilter] = useState('ALL');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [hasAccountsPermission, setHasAccountsPermission] = useState(true);
    const [summary, setSummary] = useState({
        totalIncome: 0,
        totalExpense: 0,
        profit: 0,
        profitMargin: 0,
        paidTransactions: 0,
        unpaidTransactions: 0,
    });
    const [categories, setCategories] = useState([]);

    useEffect(() => {
        const canAccess = hasAnyPermission('transactions');
        setHasAccountsPermission(canAccess);
        if (!canAccess) {
            toast.error('You do not have permission to view transactions. Please contact your administrator.');
        }
    }, [user, hasAnyPermission]);

    const fetchTransactions = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams({
                page: page.toString(),
                limit: '10',
            });

            if (search) params.append('search', search);
            if (typeFilter !== 'ALL') params.append('type', typeFilter);
            if (categoryFilter !== 'ALL') params.append('category', categoryFilter);
            if (paymentStatusFilter !== 'ALL') params.append('paymentStatus', paymentStatusFilter);
            if (startDate) params.append('startDate', startDate);
            if (endDate) params.append('endDate', endDate);

            const response = await api.get(`/transactions?${params.toString()}`);
            setTransactions(response.data.transactions);
            setTotalPages(response.data.pagination.totalPages);
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to view transactions. Please contact your administrator.',
                default: 'Failed to fetch transactions'
            });
        } finally {
            setLoading(false);
        }
    };

    const fetchSummary = async () => {
        try {
            const params = new URLSearchParams();
            if (startDate) params.append('startDate', startDate);
            if (endDate) params.append('endDate', endDate);

            const response = await api.get(`/transactions/summary?${params.toString()}`);
            setSummary(response.data);
        } catch (error) {
            // Silently fail for summary - not critical
        }
    };

    const fetchCategories = async () => {
        try {
            const response = await api.get('/transactions/categories');
            setCategories(response.data);
        } catch (error) {
            // Silently fail for categories - not critical
        }
    };

    useEffect(() => {
        if (hasAccountsPermission) {
            fetchTransactions();
            fetchSummary();
        }
    }, [page, typeFilter, categoryFilter, paymentStatusFilter, startDate, endDate, search, hasAccountsPermission]);

    useEffect(() => {
        if (hasAccountsPermission) {
            fetchCategories();
        }
    }, [hasAccountsPermission]);

    const handleDelete = async (id) => {
        if (!confirm('Are you sure you want to delete this transaction?')) return;

        try {
            await api.delete(`/transactions/${id}`);
            toast.success('Transaction deleted successfully');
            fetchTransactions();
            fetchSummary();
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to delete transactions.',
                default: 'Failed to delete transaction'
            });
        }
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
        }).format(amount);
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        });
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold">Accounts</h1>
                    <p className="text-gray-600 mt-1">Manage company income and expenses</p>
                </div>
                <Button
                    onClick={() => router.push('/accounts/new')}
                    disabled={!hasPermission('transactions', 'create')}
                >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Transaction
                </Button>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="border-none shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm text-muted-foreground">Total Income</CardTitle>
                        <span className="p-2 rounded-lg bg-green-50 text-green-700">
                            <TrendingUp className="w-4 h-4" />
                        </span>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-semibold text-slate-900">
                            {formatCurrency(summary.totalIncome)}
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm text-muted-foreground">Total Expense</CardTitle>
                        <span className="p-2 rounded-lg bg-red-50 text-red-700">
                            <TrendingDown className="w-4 h-4" />
                        </span>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-semibold text-slate-900">
                            {formatCurrency(summary.totalExpense)}
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm text-muted-foreground">Profit/Loss</CardTitle>
                        <span className={`p-2 rounded-lg ${summary.profit >= 0 ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                            <DollarSign className="w-4 h-4" />
                        </span>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-semibold text-slate-900">
                            {formatCurrency(summary.profit)}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Margin: {summary.profitMargin}%
                        </p>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm text-muted-foreground">Unpaid</CardTitle>
                        <span className="p-2 rounded-lg bg-yellow-50 text-yellow-700">
                            <AlertCircle className="w-4 h-4" />
                        </span>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-semibold text-slate-900">
                            {summary.unpaidTransactions}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Paid: {summary.paidTransactions}
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Filters */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle>Filters</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                        <div className="space-y-1">
                            <Label htmlFor="search" className="text-sm font-medium">Search</Label>
                            <div className="relative">
                                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                <Input
                                    id="search"
                                    placeholder="Description, reference..."
                                    value={search}
                                    onChange={(e) => {
                                        setSearch(e.target.value);
                                        setPage(1);
                                    }}
                                    className="pl-9 w-full"
                                />
                            </div>
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="type" className="text-sm font-medium">Type</Label>
                            <Select value={typeFilter} onValueChange={(value) => {
                                setTypeFilter(value);
                                setPage(1);
                            }}>
                                <SelectTrigger id="type" className="h-10 w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL">All Types</SelectItem>
                                    <SelectItem value="INCOME">Income</SelectItem>
                                    <SelectItem value="EXPENSE">Expense</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="category" className="text-sm font-medium">Category</Label>
                            <Select value={categoryFilter} onValueChange={(value) => {
                                setCategoryFilter(value);
                                setPage(1);
                            }}>
                                <SelectTrigger id="category" className="h-10 w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL">All Categories</SelectItem>
                                    {categories.map((cat) => (
                                        <SelectItem key={cat.name} value={cat.name}>
                                            {cat.name} ({cat.count})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="paymentStatus" className="text-sm font-medium">Payment Status</Label>
                            <Select value={paymentStatusFilter} onValueChange={(value) => {
                                setPaymentStatusFilter(value);
                                setPage(1);
                            }}>
                                <SelectTrigger id="paymentStatus" className="h-10 w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL">All Status</SelectItem>
                                    <SelectItem value="UNPAID">Unpaid</SelectItem>
                                    <SelectItem value="PARTIAL">Partial</SelectItem>
                                    <SelectItem value="PAID">Paid</SelectItem>
                                    <SelectItem value="REFUNDED">Refunded</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="tags" className="text-sm font-medium">Tags</Label>
                            <Input
                                id="tags"
                                placeholder="Type to filter tags"
                                className="w-full"
                                value=""
                                onChange={(e) => {
                                    // Tag filtering can be added later if needed
                                }}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                        <div className="space-y-1">
                            <Label htmlFor="startDate" className="text-sm font-medium">Start Date</Label>
                            <Input
                                id="startDate"
                                type="date"
                                value={startDate}
                                onChange={(e) => {
                                    setStartDate(e.target.value);
                                    setPage(1);
                                }}
                                className="h-10"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="endDate" className="text-sm font-medium">End Date</Label>
                            <Input
                                id="endDate"
                                type="date"
                                value={endDate}
                                onChange={(e) => {
                                    setEndDate(e.target.value);
                                    setPage(1);
                                }}
                                className="h-10"
                            />
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Transactions Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Transactions</CardTitle>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="text-center py-8">Loading...</div>
                    ) : transactions.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">
                            No transactions found
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="border-b">
                                        <tr className="text-left">
                                            <th className="pb-3 font-medium">Date</th>
                                            <th className="pb-3 font-medium">Type</th>
                                            <th className="pb-3 font-medium">Category</th>
                                            <th className="pb-3 font-medium">Description</th>
                                            <th className="pb-3 font-medium">Amount</th>
                                            <th className="pb-3 font-medium">Payment</th>
                                            <th className="pb-3 font-medium">Reference</th>
                                            <th className="pb-3 font-medium">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {transactions.map((transaction) => (
                                            <tr key={transaction.id} className="hover:bg-gray-50">
                                                <td className="py-3">
                                                    {formatDate(transaction.transactionDate)}
                                                </td>
                                                <td className="py-3">
                                                    <Badge className={typeColors[transaction.type]}>
                                                        {transaction.type}
                                                    </Badge>
                                                </td>
                                                <td className="py-3">{transaction.category}</td>
                                                <td className="py-3 max-w-xs truncate">
                                                    {transaction.description}
                                                </td>
                                                <td className="py-3">
                                                    <span className={`font-semibold ${transaction.type === 'INCOME' ? 'text-green-600' : 'text-red-600'}`}>
                                                        {transaction.type === 'INCOME' ? '+' : '-'}
                                                        {formatCurrency(transaction.amount)}
                                                    </span>
                                                </td>
                                                <td className="py-3">
                                                    <Badge className={paymentStatusColors[transaction.paymentStatus]}>
                                                        {transaction.paymentStatus}
                                                    </Badge>
                                                </td>
                                                <td className="py-3 text-sm text-gray-600">
                                                    {transaction.referenceNo || '-'}
                                                </td>
                                                <td className="py-3">
                                                    <div className="flex gap-2">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => router.push(`/accounts/${transaction.id}`)}
                                                            disabled={!hasPermission('transactions', 'read')}
                                                            title={!hasPermission('transactions', 'read') ? 'No permission' : 'View'}
                                                        >
                                                            <Eye className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => router.push(`/accounts/${transaction.id}/edit`)}
                                                            disabled={!hasPermission('transactions', 'update')}
                                                            title={!hasPermission('transactions', 'update') ? 'No permission' : 'Edit'}
                                                        >
                                                            <Edit className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => handleDelete(transaction.id)}
                                                            disabled={!hasPermission('transactions', 'delete')}
                                                            title={!hasPermission('transactions', 'delete') ? 'No permission' : 'Delete'}
                                                        >
                                                            <Trash2 className="h-4 w-4 text-red-600" />
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <div className="mt-4 flex justify-center gap-2">
                                    <Button
                                        variant="outline"
                                        onClick={() => setPage(p => Math.max(1, p - 1))}
                                        disabled={page === 1}
                                    >
                                        Previous
                                    </Button>
                                    <span className="flex items-center px-4">
                                        Page {page} of {totalPages}
                                    </span>
                                    <Button
                                        variant="outline"
                                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                        disabled={page === totalPages}
                                    >
                                        Next
                                    </Button>
                                </div>
                            )}
                        </>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
