'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import api from '@/lib/api';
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

export default function NewTransactionPage() {
    const router = useRouter();
    const { handleError } = useApiErrorHandler();
    const [loading, setLoading] = useState(false);
    const [customers, setCustomers] = useState([]);
    const [formData, setFormData] = useState({
        type: 'INCOME',
        category: '',
        description: '',
        amount: '',
        referenceNo: '',
        transactionDate: new Date().toISOString().slice(0, 10),
        customerId: '',
        paymentMethod: '',
        paymentStatus: 'UNPAID',
        documentUrl: '',
        notes: '',
        tagsText: '',
    });

    useEffect(() => {
        fetchCustomers();
    }, []);

    const fetchCustomers = async () => {
        try {
            const response = await api.get('/customers');
            setCustomers(response.data?.customers || response.customers || []);
        } catch (error) {
            // Silently fail for customers lookup - not critical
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
            setLoading(true);
            const payload = { ...formData };

            // Process tags
            const tags = (payload.tagsText || '')
                .split(',')
                .map(t => t.trim())
                .filter(Boolean);
            delete payload.tagsText;
            if (tags.length) payload.tags = tags;

            // Clean up empty fields
            if (!payload.customerId) delete payload.customerId;
            if (!payload.referenceNo) delete payload.referenceNo;
            if (!payload.paymentMethod) delete payload.paymentMethod;
            if (!payload.documentUrl) delete payload.documentUrl;
            if (!payload.notes) delete payload.notes;

            await api.post('/transactions', payload);
            toast.success('Transaction created successfully');
            router.push('/accounts');
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to create transactions.',
                default: 'Failed to create transaction'
            });
        } finally {
            setLoading(false);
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
                <h1 className="text-3xl font-bold">Add Transaction</h1>
                <p className="text-gray-600 mt-1">Record a new income or expense</p>
            </div>

            <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Transaction Details</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    {/* Transaction Type */}
                                    <div className="space-y-2">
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
                                    <div className="space-y-2">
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
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    {/* Amount */}
                                    <div className="space-y-2">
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
                                    <div className="space-y-2">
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
                                </div>

                                {/* Description */}
                                <div className="space-y-2">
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

                                <div className="grid grid-cols-2 gap-4">
                                    {/* Reference Number */}
                                    <div className="space-y-2">
                                        <Label htmlFor="referenceNo">Reference Number</Label>
                                        <Input
                                            id="referenceNo"
                                            placeholder="Invoice #, Receipt #, etc."
                                            value={formData.referenceNo}
                                            onChange={(e) => handleChange('referenceNo', e.target.value)}
                                        />
                                    </div>

                                    {/* Customer */}
                                    <div className="space-y-2">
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
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Payment Information</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    {/* Payment Method */}
                                    <div className="space-y-2">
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
                                    <div className="space-y-2">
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
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Additional Information</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    {/* Document URL */}
                                    <div className="space-y-2">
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
                                    <div className="space-y-2">
                                        <Label htmlFor="tagsText">Tags (comma separated)</Label>
                                        <Input
                                            id="tagsText"
                                            placeholder="e.g. urgent, monthly, recurring"
                                            value={formData.tagsText}
                                            onChange={(e) => handleChange('tagsText', e.target.value)}
                                        />
                                    </div>
                                </div>

                                {/* Notes */}
                                <div className="space-y-2">
                                    <Label htmlFor="notes">Notes</Label>
                                    <Textarea
                                        id="notes"
                                        placeholder="Additional notes..."
                                        value={formData.notes}
                                        onChange={(e) => handleChange('notes', e.target.value)}
                                        rows={3}
                                    />
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    <div className="lg:col-span-1">
                        <Card className="sticky top-6">
                            <CardHeader>
                                <CardTitle>Actions</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <Button type="submit" disabled={loading} className="w-full">
                                    <Save className="h-4 w-4 mr-2" />
                                    {loading ? 'Saving...' : 'Save Transaction'}
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => router.back()}
                                    className="w-full"
                                >
                                    Cancel
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </form>
        </div>
    );
}
