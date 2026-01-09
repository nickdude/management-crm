'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import api from '@/lib/api';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Save } from 'lucide-react';
import { toast } from 'sonner';

export default function EditTransactionPage() {
    const router = useRouter();
    const params = useParams();
    const { handleError } = useApiErrorHandler();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [customers, setCustomers] = useState([]);
    const [formData, setFormData] = useState({
        type: 'INCOME',
        category: '',
        description: '',
        amount: '',
        referenceNo: '',
        transactionDate: '',
        customerId: '',
        paymentMethod: '',
        paymentStatus: 'UNPAID',
        documentUrl: '',
        notes: '',
        tagsText: '',
    });

    useEffect(() => {
        if (params.id) {
            fetchTransaction();
            fetchCustomers();
        }
    }, [params.id]);

    const fetchTransaction = async () => {
        try {
            setLoading(true);
            const response = await api.get(`/transactions/${params.id}`);
            const transaction = response.data;

            setFormData({
                type: transaction.type,
                category: transaction.category,
                description: transaction.description,
                amount: transaction.amount.toString(),
                referenceNo: transaction.referenceNo || '',
                transactionDate: new Date(transaction.transactionDate).toISOString().slice(0, 10),
                customerId: transaction.customerId || '',
                paymentMethod: transaction.paymentMethod || '',
                paymentStatus: transaction.paymentStatus,
                documentUrl: transaction.documentUrl || '',
                notes: transaction.notes || '',
                tagsText: Array.isArray(transaction.tags) ? transaction.tags.join(', ') : '',
            });
        } catch (error) {
            handleError(error, 'Failed to load transaction');
            router.push('/accounts');
        } finally {
            setLoading(false);
        }
    };

    const fetchCustomers = async () => {
        try {
            const response = await api.get('/customers');
            setCustomers(response.data?.customers || response.customers || []);
        } catch (error) {
            handleError(error, 'Failed to fetch customers');
        }
    };

    const handleChange = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.type || !formData.category || !formData.description || !formData.amount) {
            toast.error('Please fill all required fields');
            return;
        }

        try {
            setSaving(true);
            const payload = { ...formData };

            // Process tags
            const tags = (payload.tagsText || '')
                .split(',')
                .map(t => t.trim())
                .filter(Boolean);
            delete payload.tagsText;
            if (tags.length) payload.tags = tags;

            // Clean up empty fields
            if (!payload.customerId) payload.customerId = null;
            if (!payload.referenceNo) payload.referenceNo = null;
            if (!payload.paymentMethod) payload.paymentMethod = null;
            if (!payload.documentUrl) payload.documentUrl = null;
            if (!payload.notes) payload.notes = null;

            await api.put(`/transactions/${params.id}`, payload);
            toast.success('Transaction updated successfully');
            router.push(`/accounts/${params.id}`);
        } catch (error) {
            handleError(error, 'Failed to update transaction');
        } finally {
            setSaving(false);
        }
    };

    const commonCategories = {
        INCOME: [
            'Sales Revenue',
            'Service Income',
            'Consulting',
            'Commission',
            'Interest',
            'Investment Income',
            'Refund',
            'Other Income'
        ],
        EXPENSE: [
            'Salary',
            'Rent',
            'Utilities',
            'Office Supplies',
            'Marketing',
            'Travel',
            'Insurance',
            'Taxes',
            'Professional Fees',
            'Maintenance',
            'Equipment',
            'Software',
            'Other Expense'
        ]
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

    return (
        <div className="space-y-6">
            <div>
                <Button
                    variant="ghost"
                    onClick={() => router.back()}
                    className="mb-4"
                >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back
                </Button>
                <h1 className="text-3xl font-bold">Edit Transaction</h1>
                <p className="text-gray-600 mt-1">Update transaction details</p>
            </div>

            <form onSubmit={handleSubmit}>
                <Card>
                    <CardHeader>
                        <CardTitle>Transaction Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Transaction Type */}
                            <div>
                                <Label htmlFor="type">
                                    Transaction Type <span className="text-red-500">*</span>
                                </Label>
                                <Select
                                    value={formData.type}
                                    onValueChange={(value) => {
                                        handleChange('type', value);
                                        handleChange('category', ''); // Reset category when type changes
                                    }}
                                >
                                    <SelectTrigger id="type">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="INCOME">Income</SelectItem>
                                        <SelectItem value="EXPENSE">Expense</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Category */}
                            <div>
                                <Label htmlFor="category">
                                    Category <span className="text-red-500">*</span>
                                </Label>
                                <Select
                                    value={formData.category}
                                    onValueChange={(value) => handleChange('category', value)}
                                >
                                    <SelectTrigger id="category">
                                        <SelectValue placeholder="Select category" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {commonCategories[formData.type].map((cat) => (
                                            <SelectItem key={cat} value={cat}>
                                                {cat}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Amount */}
                            <div>
                                <Label htmlFor="amount">
                                    Amount <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="amount"
                                    type="number"
                                    step="0.01"
                                    placeholder="0.00"
                                    value={formData.amount}
                                    onChange={(e) => handleChange('amount', e.target.value)}
                                    required
                                />
                            </div>

                            {/* Transaction Date */}
                            <div>
                                <Label htmlFor="transactionDate">
                                    Date <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="transactionDate"
                                    type="date"
                                    value={formData.transactionDate}
                                    onChange={(e) => handleChange('transactionDate', e.target.value)}
                                    required
                                />
                            </div>

                            {/* Description */}
                            <div className="md:col-span-2">
                                <Label htmlFor="description">
                                    Description <span className="text-red-500">*</span>
                                </Label>
                                <Textarea
                                    id="description"
                                    placeholder="Enter transaction details..."
                                    value={formData.description}
                                    onChange={(e) => handleChange('description', e.target.value)}
                                    rows={3}
                                    required
                                />
                            </div>

                            {/* Reference Number */}
                            <div>
                                <Label htmlFor="referenceNo">Reference Number</Label>
                                <Input
                                    id="referenceNo"
                                    placeholder="Invoice #, Receipt #, etc."
                                    value={formData.referenceNo}
                                    onChange={(e) => handleChange('referenceNo', e.target.value)}
                                />
                            </div>

                            {/* Customer */}
                            <div>
                                <Label htmlFor="customerId">Customer (Optional)</Label>
                                <Select
                                    value={formData.customerId || 'none'}
                                    onValueChange={(value) => handleChange('customerId', value === 'none' ? '' : value)}
                                >
                                    <SelectTrigger id="customerId">
                                        <SelectValue placeholder="Select customer" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">None</SelectItem>
                                        {customers.map((customer) => (
                                            <SelectItem key={customer.id} value={customer.id}>
                                                {customer.name} {customer.company ? `(${customer.company})` : ''}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Payment Method */}
                            <div>
                                <Label htmlFor="paymentMethod">Payment Method</Label>
                                <Select
                                    value={formData.paymentMethod || 'none'}
                                    onValueChange={(value) => handleChange('paymentMethod', value === 'none' ? '' : value)}
                                >
                                    <SelectTrigger id="paymentMethod">
                                        <SelectValue placeholder="Select method" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">None</SelectItem>
                                        <SelectItem value="Cash">Cash</SelectItem>
                                        <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                                        <SelectItem value="Credit Card">Credit Card</SelectItem>
                                        <SelectItem value="Debit Card">Debit Card</SelectItem>
                                        <SelectItem value="UPI">UPI</SelectItem>
                                        <SelectItem value="Cheque">Cheque</SelectItem>
                                        <SelectItem value="Other">Other</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Payment Status */}
                            <div>
                                <Label htmlFor="paymentStatus">Payment Status</Label>
                                <Select
                                    value={formData.paymentStatus}
                                    onValueChange={(value) => handleChange('paymentStatus', value)}
                                >
                                    <SelectTrigger id="paymentStatus">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="UNPAID">Unpaid</SelectItem>
                                        <SelectItem value="PARTIAL">Partial</SelectItem>
                                        <SelectItem value="PAID">Paid</SelectItem>
                                        <SelectItem value="REFUNDED">Refunded</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Document URL */}
                            <div>
                                <Label htmlFor="documentUrl">Document URL</Label>
                                <Input
                                    id="documentUrl"
                                    type="url"
                                    placeholder="https://..."
                                    value={formData.documentUrl}
                                    onChange={(e) => handleChange('documentUrl', e.target.value)}
                                />
                            </div>

                            {/* Tags */}
                            <div>
                                <Label htmlFor="tagsText">Tags (comma separated)</Label>
                                <Input
                                    id="tagsText"
                                    placeholder="e.g. urgent, monthly, recurring"
                                    value={formData.tagsText}
                                    onChange={(e) => handleChange('tagsText', e.target.value)}
                                />
                            </div>

                            {/* Notes */}
                            <div className="md:col-span-2">
                                <Label htmlFor="notes">Notes</Label>
                                <Textarea
                                    id="notes"
                                    placeholder="Additional notes..."
                                    value={formData.notes}
                                    onChange={(e) => handleChange('notes', e.target.value)}
                                    rows={3}
                                />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <div className="flex gap-3 justify-end mt-6">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => router.back()}
                    >
                        Cancel
                    </Button>
                    <Button type="submit" disabled={saving}>
                        <Save className="h-4 w-4 mr-2" />
                        {saving ? 'Saving...' : 'Save Changes'}
                    </Button>
                </div>
            </form>
        </div>
    );
}
