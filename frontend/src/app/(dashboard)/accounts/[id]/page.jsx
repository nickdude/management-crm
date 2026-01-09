'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import api from '@/lib/api';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
    ArrowLeft,
    Edit,
    Trash2,
    Calendar,
    DollarSign,
    FileText,
    User,
    CreditCard,
    Hash,
    Link as LinkIcon,
    Tag
} from 'lucide-react';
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

export default function TransactionDetailPage() {
    const router = useRouter();
    const params = useParams();
    const [transaction, setTransaction] = useState(null);
    const [loading, setLoading] = useState(true);
    const { handleError } = useApiErrorHandler();

    useEffect(() => {
        if (params.id) {
            fetchTransaction();
        }
    }, [params.id]);

    const fetchTransaction = async () => {
        try {
            setLoading(true);
            const response = await api.get(`/transactions/${params.id}`);
            setTransaction(response.data);
        } catch (error) {
            handleError(error, 'Failed to load transaction');
            router.push('/accounts');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!confirm('Are you sure you want to delete this transaction?')) return;

        try {
            await api.delete(`/transactions/${params.id}`);
            toast.success('Transaction deleted successfully');
            router.push('/accounts');
        } catch (error) {
            handleError(error, 'Failed to delete transaction');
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
            month: 'long',
            day: 'numeric',
        });
    };

    const formatDateTime = (date) => {
        return new Date(date).toLocaleString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-center">
                    <div className="text-lg">Loading...</div>
                </div>
            </div>
        );
    }

    if (!transaction) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-center">
                    <div className="text-lg text-gray-500">Transaction not found</div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <Button
                        variant="ghost"
                        onClick={() => router.back()}
                        className="mb-4"
                    >
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back
                    </Button>
                    <h1 className="text-3xl font-bold">Transaction Details</h1>
                    <p className="text-gray-600 mt-1">View transaction information</p>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        onClick={() => router.push(`/accounts/${params.id}/edit`)}
                    >
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                    </Button>
                    <Button
                        variant="destructive"
                        onClick={handleDelete}
                    >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Details */}
                <div className="lg:col-span-2 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Transaction Information</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
                                        <FileText className="h-4 w-4" />
                                        Type
                                    </div>
                                    <Badge className={typeColors[transaction.type]}>
                                        {transaction.type}
                                    </Badge>
                                </div>
                                <div>
                                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
                                        <Tag className="h-4 w-4" />
                                        Category
                                    </div>
                                    <div className="font-medium">{transaction.category}</div>
                                </div>
                            </div>

                            <Separator />

                            <div>
                                <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
                                    <DollarSign className="h-4 w-4" />
                                    Amount
                                </div>
                                <div className={`text-2xl font-bold ${transaction.type === 'INCOME' ? 'text-green-600' : 'text-red-600'}`}>
                                    {transaction.type === 'INCOME' ? '+' : '-'}
                                    {formatCurrency(transaction.amount)}
                                </div>
                            </div>

                            <Separator />

                            <div>
                                <div className="text-sm text-gray-600 mb-1">Description</div>
                                <div className="text-base">{transaction.description}</div>
                            </div>

                            {transaction.notes && (
                                <>
                                    <Separator />
                                    <div>
                                        <div className="text-sm text-gray-600 mb-1">Notes</div>
                                        <div className="text-base text-gray-700">{transaction.notes}</div>
                                    </div>
                                </>
                            )}

                            {transaction.tags && transaction.tags.length > 0 && (
                                <>
                                    <Separator />
                                    <div>
                                        <div className="text-sm text-gray-600 mb-2">Tags</div>
                                        <div className="flex flex-wrap gap-2">
                                            {transaction.tags.map((tag, index) => (
                                                <Badge key={index} variant="secondary">
                                                    {tag}
                                                </Badge>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            )}
                        </CardContent>
                    </Card>

                    {transaction.customer && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Customer Details</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div>
                                    <div className="text-sm text-gray-600">Name</div>
                                    <div className="font-medium">{transaction.customer.name}</div>
                                </div>
                                {transaction.customer.email && (
                                    <div>
                                        <div className="text-sm text-gray-600">Email</div>
                                        <div>{transaction.customer.email}</div>
                                    </div>
                                )}
                                {transaction.customer.phone && (
                                    <div>
                                        <div className="text-sm text-gray-600">Phone</div>
                                        <div>{transaction.customer.phone}</div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    )}
                </div>

                {/* Sidebar */}
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Payment Details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <div className="text-sm text-gray-600 mb-1">Status</div>
                                <Badge className={paymentStatusColors[transaction.paymentStatus]}>
                                    {transaction.paymentStatus}
                                </Badge>
                            </div>

                            {transaction.paymentMethod && (
                                <div>
                                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
                                        <CreditCard className="h-4 w-4" />
                                        Payment Method
                                    </div>
                                    <div className="font-medium">{transaction.paymentMethod}</div>
                                </div>
                            )}

                            {transaction.referenceNo && (
                                <div>
                                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
                                        <Hash className="h-4 w-4" />
                                        Reference Number
                                    </div>
                                    <div className="font-medium">{transaction.referenceNo}</div>
                                </div>
                            )}

                            <Separator />

                            <div>
                                <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
                                    <Calendar className="h-4 w-4" />
                                    Transaction Date
                                </div>
                                <div className="font-medium">{formatDate(transaction.transactionDate)}</div>
                            </div>

                            {transaction.documentUrl && (
                                <>
                                    <Separator />
                                    <div>
                                        <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
                                            <LinkIcon className="h-4 w-4" />
                                            Document
                                        </div>
                                        <a
                                            href={transaction.documentUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-blue-600 hover:underline text-sm"
                                        >
                                            View Document
                                        </a>
                                    </div>
                                </>
                            )}
                        </CardContent>
                    </Card>

                    {transaction.invoice && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Linked Invoice</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-2">
                                    <div>
                                        <div className="text-sm text-gray-600">Invoice Number</div>
                                        <div className="font-medium">{transaction.invoice.invoiceNumber}</div>
                                    </div>
                                    <div>
                                        <div className="text-sm text-gray-600">Total</div>
                                        <div className="font-medium">{formatCurrency(transaction.invoice.total)}</div>
                                    </div>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => router.push(`/invoices/${transaction.invoice.id}`)}
                                        className="w-full mt-2"
                                    >
                                        View Invoice
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    <Card>
                        <CardHeader>
                            <CardTitle>Created By</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                    <User className="h-4 w-4 text-gray-600" />
                                    <div className="font-medium">
                                        {transaction.createdBy.firstName} {transaction.createdBy.lastName}
                                    </div>
                                </div>
                                <div className="text-sm text-gray-600">
                                    {formatDateTime(transaction.createdAt)}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
