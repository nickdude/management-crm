'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import { usePermissions } from '@/hooks/usePermissions';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { ArrowLeft, Eye, Edit, Trash2, Plus } from 'lucide-react';
import { toast } from 'sonner';

const statusColors = {
    DRAFT: 'bg-gray-100 text-gray-800',
    SENT: 'bg-blue-100 text-blue-800',
    PAID: 'bg-green-100 text-green-800',
    OVERDUE: 'bg-red-100 text-red-800',
    CANCELLED: 'bg-orange-100 text-orange-800'
};

const paymentStatusColors = {
    UNPAID: 'bg-yellow-100 text-yellow-800',
    PAID: 'bg-green-100 text-green-800'
};

export default function InvoicesPage() {
    const router = useRouter();
    const { handleError } = useApiErrorHandler();
    const { hasPermission, hasAnyPermission } = usePermissions();
    const [invoices, setInvoices] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState('');
    const [paymentStatusFilter, setPaymentStatusFilter] = useState('');
    const [customerFilter, setCustomerFilter] = useState('');
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');
    const [dateError, setDateError] = useState('');
    const [deleteId, setDeleteId] = useState(null);
    const [hasInvoicesPermission, setHasInvoicesPermission] = useState(true);
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 10,
        total: 0,
        pages: 1
    });

    useEffect(() => {
        fetchCustomers();
    }, []);

    useEffect(() => {
        const canAccess = hasAnyPermission('invoices');
        setHasInvoicesPermission(canAccess);
        if (!canAccess) {
            toast.error('You do not have permission to view invoices. Please contact your administrator.');
        }
    }, [hasAnyPermission]);

    useEffect(() => {
        if (hasInvoicesPermission) {
            fetchInvoices(1);
        }
    }, [statusFilter, paymentStatusFilter, customerFilter, fromDate, toDate, hasInvoicesPermission]);

    const fetchCustomers = async () => {
        try {
            const response = await api.get('/customers');
            const list = response?.data?.data?.customers || response?.data?.customers || [];
            setCustomers(Array.isArray(list) ? list : []);
        } catch (error) {
            // Silently fail for customers lookup - not critical
            setCustomers([]);
        }
    };

    const fetchInvoices = async (page = 1) => {
        try {
            setLoading(true);
            const params = new URLSearchParams({
                page: page,
                limit: pagination.limit
            });
            if (statusFilter) params.append('status', statusFilter);
            if (paymentStatusFilter) params.append('paymentStatus', paymentStatusFilter);
            if (customerFilter) params.append('customerId', customerFilter);
            if (fromDate) params.append('fromDate', fromDate);
            if (toDate) params.append('toDate', toDate);

            const response = await api.get(`/invoices?${params.toString()}`);
            const payload = response?.data?.data || response?.data || {};
            const list = payload.invoices || payload.data || payload || [];
            const pageData = payload.pagination || response?.data?.pagination;

            setInvoices(Array.isArray(list) ? list : []);
            if (pageData) {
                setPagination(pageData);
            }
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to view invoices. Please contact your administrator.',
                default: 'Failed to fetch invoices'
            });
            setInvoices([]);
        } finally {
            setLoading(false);
        }
    };

    const handleDateChange = (field, value) => {
        if (field === 'fromDate') {
            setFromDate(value);
            if (toDate && value && new Date(value) > new Date(toDate)) {
                setDateError('From date cannot be greater than To date');
            } else {
                setDateError('');
            }
        } else {
            setToDate(value);
            if (fromDate && value && new Date(fromDate) > new Date(value)) {
                setDateError('To date cannot be less than From date');
            } else {
                setDateError('');
            }
        }
    };

    const handleDelete = async (id) => {
        if (deleteId === id) {
            try {
                await api.delete(`/invoices/${id}`);
                toast.success('Invoice deleted successfully');
                await fetchInvoices();
                setDeleteId(null);
            } catch (error) {
                handleError(error, {
                    permission: 'You do not have permission to delete invoices.',
                    default: 'Failed to delete invoice'
                });
            }
        } else {
            setDeleteId(id);
        }
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR'
        }).format(amount || 0);
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-4">
                    <Button
                        variant="ghost"
                        onClick={() => router.push('/')}
                    >
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Dashboard
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold">Invoices</h1>
                        <p className="text-gray-600 mt-1">Manage and track your invoices</p>
                    </div>
                </div>
                <Button onClick={() => router.push('/invoices/new')} disabled={!hasPermission('invoices', 'create')}>
                    <Plus className="h-4 w-4 mr-2" />
                    New Invoice
                </Button>
            </div>

            {!hasInvoicesPermission ? (
                <Card>
                    <CardContent className="pt-6">
                        <div className="text-center py-12">
                            <p className="text-lg text-gray-600">You do not have permission to view invoices.</p>
                            <p className="text-sm text-gray-500 mt-2">Please contact your administrator.</p>
                        </div>
                    </CardContent>
                </Card>
            ) : (
                <>

                    {/* Filters */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Filters</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="status">Status</Label>
                                        <Select value={statusFilter || 'all'} onValueChange={(value) => setStatusFilter(value === 'all' ? '' : value)}>
                                            <SelectTrigger id="status">
                                                <SelectValue placeholder="All Statuses" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">All Statuses</SelectItem>
                                                <SelectItem value="DRAFT">Draft</SelectItem>
                                                <SelectItem value="SENT">Sent</SelectItem>
                                                <SelectItem value="PAID">Paid</SelectItem>
                                                <SelectItem value="OVERDUE">Overdue</SelectItem>
                                                <SelectItem value="CANCELLED">Cancelled</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="payment">Payment Status</Label>
                                        <Select value={paymentStatusFilter || 'all'} onValueChange={(value) => setPaymentStatusFilter(value === 'all' ? '' : value)}>
                                            <SelectTrigger id="payment">
                                                <SelectValue placeholder="All Payment Status" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">All Payment Status</SelectItem>
                                                <SelectItem value="UNPAID">Unpaid</SelectItem>
                                                <SelectItem value="PAID">Paid</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="customer">Customer</Label>
                                        <Select value={customerFilter || 'all'} onValueChange={(value) => setCustomerFilter(value === 'all' ? '' : value)}>
                                            <SelectTrigger id="customer">
                                                <SelectValue placeholder="All Customers" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">All Customers</SelectItem>
                                                {customers.length === 0 ? (
                                                    <SelectItem value="none" disabled>
                                                        No customers found
                                                    </SelectItem>
                                                ) : (
                                                    customers.map((customer) => (
                                                        <SelectItem key={customer.id} value={customer.id}>
                                                            {customer.name} {customer.email ? `(${customer.email})` : ''}
                                                        </SelectItem>
                                                    ))
                                                )}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="fromDate">From Date</Label>
                                        <Input
                                            id="fromDate"
                                            type="date"
                                            value={fromDate}
                                            onChange={(e) => handleDateChange('fromDate', e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="toDate">To Date</Label>
                                        <Input
                                            id="toDate"
                                            type="date"
                                            value={toDate}
                                            onChange={(e) => handleDateChange('toDate', e.target.value)}
                                        />
                                    </div>
                                </div>
                                {dateError && (
                                    <div className="text-sm text-red-600 font-medium">
                                        {dateError}
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Invoices Table */}
                    {loading ? (
                        <div className="flex justify-center items-center h-64">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                        </div>
                    ) : invoices.length === 0 ? (
                        <Card>
                            <CardContent className="text-center py-12">
                                <p className="text-gray-600 mb-4">No invoices found</p>
                                <Button onClick={() => router.push('/invoices/new')}>
                                    <Plus className="h-4 w-4 mr-2" />
                                    Create First Invoice
                                </Button>
                            </CardContent>
                        </Card>
                    ) : (
                        <>
                            <Card>
                                <CardContent className="p-0">
                                    <div className="overflow-x-auto">
                                        <table className="w-full">
                                            <thead>
                                                <tr className="border-b">
                                                    <th className="text-left p-4 font-semibold">Number</th>
                                                    <th className="text-left p-4 font-semibold">Customer</th>
                                                    <th className="text-left p-4 font-semibold">Amount</th>
                                                    <th className="text-left p-4 font-semibold">Status</th>
                                                    <th className="text-left p-4 font-semibold">Payment</th>
                                                    <th className="text-left p-4 font-semibold">Due Date</th>
                                                    <th className="text-left p-4 font-semibold">Created</th>
                                                    <th className="text-left p-4 font-semibold">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {invoices.map((invoice) => (
                                                    <tr key={invoice.id} className="border-b hover:bg-muted/50">
                                                        <td className="p-4 font-medium">{invoice.invoiceNumber}</td>
                                                        <td className="p-4">
                                                            <div>
                                                                <div className="font-medium">{invoice.customer?.name || 'N/A'}</div>
                                                                <div className="text-sm text-gray-600">{invoice.customer?.email}</div>
                                                            </div>
                                                        </td>
                                                        <td className="p-4 font-medium">{formatCurrency(invoice.total)}</td>
                                                        <td className="p-4">
                                                            <Badge className={statusColors[invoice.status]}>
                                                                {invoice.status}
                                                            </Badge>
                                                        </td>
                                                        <td className="p-4">
                                                            <Badge className={paymentStatusColors[invoice.paymentStatus]}>
                                                                {invoice.paymentStatus}
                                                            </Badge>
                                                        </td>
                                                        <td className="p-4">
                                                            {invoice.dueDate ? formatDate(invoice.dueDate) : '-'}
                                                        </td>
                                                        <td className="p-4 text-sm text-gray-600">
                                                            {formatDate(invoice.createdAt)}
                                                        </td>
                                                        <td className="p-4">
                                                            <div className="flex gap-2">
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    onClick={() => router.push(`/invoices/${invoice.id}`)}
                                                                    disabled={!hasPermission('invoices', 'read')}
                                                                    title={!hasPermission('invoices', 'read') ? 'No permission' : 'View invoice'}
                                                                >
                                                                    <Eye className="h-4 w-4" />
                                                                </Button>
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    onClick={() => router.push(`/invoices/${invoice.id}/edit`)}
                                                                    disabled={!hasPermission('invoices', 'update')}
                                                                    title={!hasPermission('invoices', 'update') ? 'No permission' : 'Edit invoice'}
                                                                >
                                                                    <Edit className="h-4 w-4" />
                                                                </Button>
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    onClick={() => handleDelete(invoice.id)}
                                                                    disabled={!hasPermission('invoices', 'delete')}
                                                                    title={!hasPermission('invoices', 'delete') ? 'No permission' : 'Delete invoice'}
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
                                </CardContent>
                            </Card>

                            {/* Pagination */}
                            {pagination.pages > 1 && (
                                <div className="flex justify-between items-center">
                                    <p className="text-sm text-gray-600">
                                        Showing page {pagination.page} of {pagination.pages} ({pagination.total} total)
                                    </p>
                                    <div className="flex gap-2">
                                        <Button
                                            variant="outline"
                                            onClick={() => fetchInvoices(Math.max(1, pagination.page - 1))}
                                            disabled={pagination.page === 1}
                                        >
                                            Previous
                                        </Button>
                                        <Button
                                            variant="outline"
                                            onClick={() => fetchInvoices(Math.min(pagination.pages, pagination.page + 1))}
                                            disabled={pagination.page === pagination.pages}
                                        >
                                            Next
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </>
            )}
        </div>
    );
}
