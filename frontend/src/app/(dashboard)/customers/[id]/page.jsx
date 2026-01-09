'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import api from '@/lib/api';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Edit, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

export default function CustomerDetailPage() {
    const router = useRouter();
    const params = useParams();
    const { handleError } = useApiErrorHandler();
    const [loading, setLoading] = useState(true);
    const [customer, setCustomer] = useState(null);
    const [deleteId, setDeleteId] = useState(null);

    useEffect(() => {
        fetchCustomer();
    }, [params.id]);

    const fetchCustomer = async () => {
        try {
            const response = await api.get(`/customers/${params.id}`);
            setCustomer(response.data.customer);
        } catch (error) {
            handleError(error, 'Failed to fetch customer');
            router.push('/customers');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (deleteId !== params.id) {
            setDeleteId(params.id);
            return;
        }

        try {
            await api.delete(`/customers/${params.id}`);
            toast.success('Customer deleted successfully');
            router.push('/customers');
        } catch (error) {
            handleError(error, 'Failed to delete customer');
            setDeleteId(null);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            </div>
        );
    }

    if (!customer) {
        return (
            <div className="text-center py-12">
                <p className="text-gray-600">Customer not found</p>
                <Button onClick={() => router.push('/customers')} className="mt-4">
                    Back to Customers
                </Button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => router.back()}
                    >
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back
                    </Button>
                    <h1 className="text-3xl font-bold">{customer.name}</h1>
                </div>
                <div className="flex gap-2">
                    <Button
                        onClick={() => router.push(`/customers/${customer.id}/edit`)}
                        className="bg-blue-600 hover:bg-blue-700"
                    >
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                    </Button>
                    <Button
                        onClick={handleDelete}
                        variant="destructive"
                        className={deleteId === params.id ? 'bg-red-700' : 'bg-red-600'}
                    >
                        <Trash2 className="h-4 w-4 mr-2" />
                        {deleteId === params.id ? 'Confirm Delete' : 'Delete'}
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Basic Information */}
                <Card className="md:col-span-2">
                    <CardHeader>
                        <CardTitle>Contact Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-gray-600">Email</p>
                                <p className="font-medium">{customer.email || '-'}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">Phone</p>
                                <p className="font-medium">{customer.phone}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">Company</p>
                                <p className="font-medium">{customer.company || '-'}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">GSTIN</p>
                                <p className="font-medium">{customer.gstin || '-'}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">Credit Limit</p>
                                <p className="font-medium">₹{customer.creditLimit?.toFixed(2) || '0.00'}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">Credit Used</p>
                                <p className="font-medium">₹{customer.creditUsed?.toFixed(2) || '0.00'}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Summary Stats */}
                <Card>
                    <CardHeader>
                        <CardTitle>Summary</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <p className="text-sm text-gray-600">Quotations</p>
                            <p className="text-2xl font-bold">{customer.quotations?.length || 0}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-600">Invoices</p>
                            <p className="text-2xl font-bold">{customer.invoices?.length || 0}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-600">Orders</p>
                            <p className="text-2xl font-bold">{customer.orders?.length || 0}</p>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Billing Address */}
            {customer.billingAddress && (
                <Card>
                    <CardHeader>
                        <CardTitle>Billing Address</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-sm space-y-1">
                            {customer.billingAddress.street && <p>{customer.billingAddress.street}</p>}
                            {customer.billingAddress.city && <p>{customer.billingAddress.city}</p>}
                            {customer.billingAddress.state && <p>{customer.billingAddress.state}</p>}
                            {customer.billingAddress.zipCode && <p>{customer.billingAddress.zipCode}</p>}
                            {customer.billingAddress.country && <p>{customer.billingAddress.country}</p>}
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Shipping Address */}
            {customer.shippingAddress && (
                <Card>
                    <CardHeader>
                        <CardTitle>Shipping Address</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-sm space-y-1">
                            {customer.shippingAddress.street && <p>{customer.shippingAddress.street}</p>}
                            {customer.shippingAddress.city && <p>{customer.shippingAddress.city}</p>}
                            {customer.shippingAddress.state && <p>{customer.shippingAddress.state}</p>}
                            {customer.shippingAddress.zipCode && <p>{customer.shippingAddress.zipCode}</p>}
                            {customer.shippingAddress.country && <p>{customer.shippingAddress.country}</p>}
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Related Quotations */}
            {customer.quotations && customer.quotations.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle>Related Quotations ({customer.quotations.length})</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                            {customer.quotations.map((quotation) => (
                                <div key={quotation.id} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                                    <div>
                                        <p className="font-medium">{quotation.quotationNumber}</p>
                                        <p className="text-sm text-gray-600">{new Date(quotation.createdAt).toLocaleDateString()}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-medium">₹{quotation.total?.toFixed(2)}</p>
                                        <Badge variant="outline">{quotation.status}</Badge>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Related Invoices */}
            {customer.invoices && customer.invoices.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle>Related Invoices ({customer.invoices.length})</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                            {customer.invoices.map((invoice) => (
                                <div key={invoice.id} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                                    <div>
                                        <p className="font-medium">{invoice.invoiceNumber}</p>
                                        <p className="text-sm text-gray-600">{new Date(invoice.createdAt).toLocaleDateString()}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-medium">₹{invoice.total?.toFixed(2)}</p>
                                        <div className="flex gap-1 justify-end">
                                            <Badge variant="outline">{invoice.status}</Badge>
                                            <Badge variant="outline">{invoice.paymentStatus}</Badge>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Related Orders */}
            {customer.orders && customer.orders.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle>Related Orders ({customer.orders.length})</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                            {customer.orders.map((order) => (
                                <div key={order.id} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                                    <div>
                                        <p className="font-medium">{order.orderNumber}</p>
                                        <p className="text-sm text-gray-600">{new Date(order.createdAt).toLocaleDateString()}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-medium">₹{order.total?.toFixed(2)}</p>
                                        <Badge variant="outline">{order.status}</Badge>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
