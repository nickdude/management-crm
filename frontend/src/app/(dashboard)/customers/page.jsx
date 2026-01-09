'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import { usePermissions } from '@/hooks/usePermissions';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Eye, Edit, Trash2, Plus, Search, Upload } from 'lucide-react';
import { toast } from 'sonner';

export default function CustomersPage() {
    const router = useRouter();
    const { handleError } = useApiErrorHandler();
    const { hasPermission, hasAnyPermission } = usePermissions();
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [deleteId, setDeleteId] = useState(null);
    const [hasCustomersPermission, setHasCustomersPermission] = useState(true);
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 10,
        total: 0,
        pages: 1
    });

    useEffect(() => {
        const canAccess = hasAnyPermission('customers');
        setHasCustomersPermission(canAccess);
        if (!canAccess) {
            toast.error('You do not have permission to view customers. Please contact your administrator.');
        }
    }, [hasAnyPermission]);

    useEffect(() => {
        if (hasCustomersPermission) {
            fetchCustomers(1);
        }
    }, [searchTerm, hasCustomersPermission]);

    const fetchCustomers = async (page = 1) => {
        try {
            setLoading(true);
            const params = new URLSearchParams({
                page: page,
                limit: pagination.limit,
                ...(searchTerm && { search: searchTerm })
            });

            const response = await api.get(`/customers?${params.toString()}`);
            const customersData = response?.data?.customers || [];
            setCustomers(Array.isArray(customersData) ? customersData : []);
            if (response?.data?.pagination) {
                setPagination(response.data.pagination);
            }
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to view customers. Please contact your administrator.',
                default: 'Failed to fetch customers'
            });
            setCustomers([]);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (deleteId === id) {
            try {
                await api.delete(`/customers/${id}`);
                toast.success('Customer deleted successfully');
                await fetchCustomers(1);
                setDeleteId(null);
            } catch (error) {
                handleError(error, {
                    permission: 'You do not have permission to delete customers.',
                    default: 'Failed to delete customer'
                });
            }
        } else {
            setDeleteId(id);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold">Customers</h1>
                    <p className="text-gray-600 mt-1">Manage your customers</p>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        onClick={() => router.push('/customers/import')}
                        disabled={!hasPermission('customers', 'create')}
                    >
                        <Upload className="h-4 w-4 mr-2" />
                        Import
                    </Button>
                    <Button
                        onClick={() => router.push('/customers/new')}
                        disabled={!hasPermission('customers', 'create')}
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Customer
                    </Button>
                </div>
            </div>

            {!hasCustomersPermission ? (
                <Card>
                    <CardContent className="pt-6">
                        <div className="text-center py-12">
                            <p className="text-lg text-gray-600">You do not have permission to view customers.</p>
                            <p className="text-sm text-gray-500 mt-2">Please contact your administrator.</p>
                        </div>
                    </CardContent>
                </Card>
            ) : (
                <>
                    {/* Search Bar */}
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex gap-2">
                                <div className="flex-1 relative">
                                    <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                                    <Input
                                        placeholder="Search by name, email, phone, or company..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="pl-10"
                                    />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Customers Table */}
                    {loading ? (
                        <div className="flex justify-center items-center h-64">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                        </div>
                    ) : customers.length === 0 ? (
                        <Card>
                            <CardContent className="text-center py-12">
                                <p className="text-gray-600 mb-4">No customers found</p>
                                <Button onClick={() => router.push('/customers/new')} disabled={!hasPermission('customers', 'create')}>
                                    <Plus className="h-4 w-4 mr-2" />
                                    Create First Customer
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
                                                    <th className="text-left p-4 font-semibold">Name</th>
                                                    <th className="text-left p-4 font-semibold">Email</th>
                                                    <th className="text-left p-4 font-semibold">Phone</th>
                                                    <th className="text-left p-4 font-semibold">Company</th>
                                                    <th className="text-left p-4 font-semibold">Quotations</th>
                                                    <th className="text-left p-4 font-semibold">Invoices</th>
                                                    <th className="text-left p-4 font-semibold">Orders</th>
                                                    <th className="text-left p-4 font-semibold">Credit Limit</th>
                                                    <th className="text-left p-4 font-semibold">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {customers.map((customer) => (
                                                    <tr key={customer.id} className="border-b hover:bg-muted/50">
                                                        <td className="p-4 font-medium">{customer.name}</td>
                                                        <td className="p-4">{customer.email || '-'}</td>
                                                        <td className="p-4">{customer.phone}</td>
                                                        <td className="p-4">{customer.company || '-'}</td>
                                                        <td className="p-4 text-center">
                                                            <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-sm">
                                                                {customer.quotationCount || 0}
                                                            </span>
                                                        </td>
                                                        <td className="p-4 text-center">
                                                            <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-sm">
                                                                {customer.invoiceCount || 0}
                                                            </span>
                                                        </td>
                                                        <td className="p-4 text-center">
                                                            <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded-full text-sm">
                                                                {customer.orderCount || 0}
                                                            </span>
                                                        </td>
                                                        <td className="p-4">₹{customer.creditLimit?.toFixed(2) || '0.00'}</td>
                                                        <td className="p-4">
                                                            <div className="flex gap-2">
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    onClick={() => router.push(`/customers/${customer.id}`)}
                                                                    disabled={!hasPermission('customers', 'read')}
                                                                    title={!hasPermission('customers', 'read') ? 'No permission' : 'View customer'}
                                                                >
                                                                    <Eye className="h-4 w-4" />
                                                                </Button>
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    onClick={() => router.push(`/customers/${customer.id}/edit`)}
                                                                    disabled={!hasPermission('customers', 'update')}
                                                                    title={!hasPermission('customers', 'update') ? 'No permission' : 'Edit customer'}
                                                                >
                                                                    <Edit className="h-4 w-4" />
                                                                </Button>
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    onClick={() => handleDelete(customer.id)}
                                                                    disabled={!hasPermission('customers', 'delete')}
                                                                    title={!hasPermission('customers', 'delete') ? 'No permission' : 'Delete customer'}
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
                                            onClick={() => fetchCustomers(Math.max(1, pagination.page - 1))}
                                            disabled={pagination.page === 1}
                                        >
                                            Previous
                                        </Button>
                                        <Button
                                            variant="outline"
                                            onClick={() => fetchCustomers(Math.min(pagination.pages, pagination.page + 1))}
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
