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
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

export default function NewQuotationPage() {
    const router = useRouter();
    const { handleError } = useApiErrorHandler();
    const [loading, setLoading] = useState(false);
    const [customers, setCustomers] = useState([]);
    const [formData, setFormData] = useState({
        customerId: '',
        items: [
            { description: '', quantity: 1, unitPrice: 0, taxRate: 0, discount: 0 }
        ],
        termsConditions: '',
        notes: '',
        validUntil: ''
    });

    useEffect(() => {
        fetchCustomers();
    }, []);

    const fetchCustomers = async () => {
        try {
            const response = await api.get('/customers');
            const customersList = response.data?.data?.customers || response.data?.customers || [];
            setCustomers(Array.isArray(customersList) ? customersList : []);
        } catch (error) {
            // Silently fail for customers lookup - not critical
            setCustomers([]);
        }
    };

    const handleChange = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const handleItemChange = (index, field, value) => {
        const newItems = [...formData.items];
        newItems[index] = { ...newItems[index], [field]: value };
        setFormData((prev) => ({ ...prev, items: newItems }));
    };

    const addItem = () => {
        setFormData((prev) => ({
            ...prev,
            items: [
                ...prev.items,
                { description: '', quantity: 1, unitPrice: 0, taxRate: 0, discount: 0 }
            ]
        }));
    };

    const removeItem = (index) => {
        if (formData.items.length === 1) {
            toast.error('Quotation must have at least one item');
            return;
        }
        setFormData((prev) => ({
            ...prev,
            items: prev.items.filter((_, i) => i !== index)
        }));
    };

    const calculateTotals = () => {
        let subtotal = 0;
        let taxAmount = 0;

        formData.items.forEach((item) => {
            const itemSubtotal = parseFloat(item.quantity) * parseFloat(item.unitPrice);
            const itemDiscount = (itemSubtotal * (parseFloat(item.discount) || 0)) / 100;
            const taxableAmount = itemSubtotal - itemDiscount;
            const itemTax = (taxableAmount * (parseFloat(item.taxRate) || 0)) / 100;
            subtotal += itemSubtotal - itemDiscount;
            taxAmount += itemTax;
        });

        return { subtotal, taxAmount, total: subtotal + taxAmount };
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.customerId) {
            toast.error('Please select a customer');
            return;
        }

        if (formData.items.length === 0) {
            toast.error('Please add at least one item');
            return;
        }

        // Validate items
        for (const item of formData.items) {
            if (!item.description || !item.quantity || !item.unitPrice) {
                toast.error('Please fill all item fields');
                return;
            }
        }

        try {
            setLoading(true);
            const payload = {
                customerId: formData.customerId,
                items: formData.items.map(item => ({
                    description: item.description,
                    quantity: parseFloat(item.quantity),
                    unitPrice: parseFloat(item.unitPrice),
                    taxRate: parseFloat(item.taxRate) || 0,
                    discount: parseFloat(item.discount) || 0
                })),
                termsConditions: formData.termsConditions || undefined,
                notes: formData.notes || undefined,
                validUntil: formData.validUntil || undefined
            };

            const response = await api.post('/quotations', payload);
            toast.success('Quotation created successfully');
            router.push('/quotations');
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to create quotations.',
                default: 'Failed to create quotation'
            });
        } finally {
            setLoading(false);
        }
    };

    const { subtotal, taxAmount, total } = calculateTotals();

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button
                        variant="ghost"
                        onClick={() => router.back()}
                    >
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back
                    </Button>
                    <h1 className="text-3xl font-bold">Create Quotation</h1>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Quotation Details</CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Customer Selection */}
                        <div className="space-y-2">
                            <Label htmlFor="customerId">
                                Customer <span className="text-red-500">*</span>
                            </Label>
                            <Select
                                value={formData.customerId}
                                onValueChange={(value) => handleChange('customerId', value)}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a customer" />
                                </SelectTrigger>
                                <SelectContent>
                                    {customers.map((customer) => (
                                        <SelectItem key={customer.id} value={customer.id}>
                                            {customer.name} {customer.email ? `(${customer.email})` : ''}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Items Section */}
                        <div className="space-y-4">
                            <div className="flex justify-between items-center">
                                <Label className="text-lg font-semibold">
                                    Items <span className="text-red-500">*</span>
                                </Label>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={addItem}
                                >
                                    <Plus className="h-4 w-4 mr-2" />
                                    Add Item
                                </Button>
                            </div>

                            {formData.items.map((item, index) => (
                                <div key={index} className="border p-4 rounded-lg space-y-4">
                                    <div className="flex justify-between items-start">
                                        <h3 className="font-semibold">Item {index + 1}</h3>
                                        {formData.items.length > 1 && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => removeItem(index)}
                                                className="text-red-600"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="col-span-2">
                                            <Label htmlFor={`description-${index}`}>Description *</Label>
                                            <Textarea
                                                id={`description-${index}`}
                                                value={item.description}
                                                onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                                                placeholder="Item description"
                                                className="mt-1"
                                            />
                                        </div>
                                        <div>
                                            <Label htmlFor={`quantity-${index}`}>Quantity *</Label>
                                            <Input
                                                id={`quantity-${index}`}
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                value={item.quantity}
                                                onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                                                className="mt-1"
                                            />
                                        </div>
                                        <div>
                                            <Label htmlFor={`unitPrice-${index}`}>Unit Price *</Label>
                                            <Input
                                                id={`unitPrice-${index}`}
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                value={item.unitPrice}
                                                onChange={(e) => handleItemChange(index, 'unitPrice', e.target.value)}
                                                className="mt-1"
                                            />
                                        </div>
                                        <div>
                                            <Label htmlFor={`discount-${index}`}>Discount %</Label>
                                            <Input
                                                id={`discount-${index}`}
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                value={item.discount}
                                                onChange={(e) => handleItemChange(index, 'discount', e.target.value)}
                                                className="mt-1"
                                            />
                                        </div>
                                        <div>
                                            <Label htmlFor={`taxRate-${index}`}>Tax Rate %</Label>
                                            <Input
                                                id={`taxRate-${index}`}
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                value={item.taxRate}
                                                onChange={(e) => handleItemChange(index, 'taxRate', e.target.value)}
                                                className="mt-1"
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Totals */}
                        <div className="border-t pt-4 space-y-2">
                            <div className="flex justify-end gap-8">
                                <div>
                                    <p className="text-sm text-gray-600">Subtotal</p>
                                    <p className="text-lg font-semibold">₹{subtotal.toFixed(2)}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-600">Tax</p>
                                    <p className="text-lg font-semibold">₹{taxAmount.toFixed(2)}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-600">Total</p>
                                    <p className="text-lg font-semibold">₹{total.toFixed(2)}</p>
                                </div>
                            </div>
                        </div>

                        {/* Additional Details */}
                        <div className="space-y-4">
                            <div>
                                <Label htmlFor="validUntil">Valid Until</Label>
                                <Input
                                    id="validUntil"
                                    type="date"
                                    value={formData.validUntil}
                                    onChange={(e) => handleChange('validUntil', e.target.value)}
                                    className="mt-1"
                                />
                            </div>

                            <div>
                                <Label htmlFor="termsConditions">Terms & Conditions</Label>
                                <Textarea
                                    id="termsConditions"
                                    value={formData.termsConditions}
                                    onChange={(e) => handleChange('termsConditions', e.target.value)}
                                    placeholder="Add terms and conditions"
                                    className="mt-1"
                                    rows={3}
                                />
                            </div>

                            <div>
                                <Label htmlFor="notes">Notes</Label>
                                <Textarea
                                    id="notes"
                                    value={formData.notes}
                                    onChange={(e) => handleChange('notes', e.target.value)}
                                    placeholder="Add notes"
                                    className="mt-1"
                                    rows={3}
                                />
                            </div>
                        </div>

                        {/* Submit Button */}
                        <div className="flex gap-4">
                            <Button
                                type="submit"
                                disabled={loading}
                                className="bg-blue-600 hover:bg-blue-700"
                            >
                                {loading ? 'Creating...' : 'Create Quotation'}
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => router.back()}
                            >
                                Cancel
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
