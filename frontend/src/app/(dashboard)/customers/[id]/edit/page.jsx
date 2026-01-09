'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import api from '@/lib/api';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

export default function EditCustomerPage() {
    const router = useRouter();
    const params = useParams();
    const { handleError } = useApiErrorHandler();
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        company: '',
        gstin: '',
        creditLimit: '',
        billingAddress: {
            street: '',
            city: '',
            state: '',
            zipCode: '',
            country: ''
        },
        shippingAddress: {
            street: '',
            city: '',
            state: '',
            zipCode: '',
            country: ''
        }
    });

    useEffect(() => {
        fetchCustomer();
    }, [params.id]);

    const fetchCustomer = async () => {
        try {
            const response = await api.get(`/customers/${params.id}`);
            const customer = response.data.customer;
            setFormData({
                name: customer.name || '',
                email: customer.email || '',
                phone: customer.phone || '',
                company: customer.company || '',
                gstin: customer.gstin || '',
                creditLimit: customer.creditLimit?.toString() || '',
                billingAddress: customer.billingAddress || {
                    street: '',
                    city: '',
                    state: '',
                    zipCode: '',
                    country: ''
                },
                shippingAddress: customer.shippingAddress || {
                    street: '',
                    city: '',
                    state: '',
                    zipCode: '',
                    country: ''
                }
            });
        } catch (error) {
            handleError(error, 'Failed to fetch customer');
            router.push('/customers');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const handleAddressChange = (type, field, value) => {
        setFormData((prev) => ({
            ...prev,
            [type]: { ...prev[type], [field]: value }
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.name || !formData.phone) {
            toast.error('Please fill all required fields');
            return;
        }

        try {
            setSubmitting(true);
            const payload = {
                name: formData.name,
                email: formData.email || undefined,
                phone: formData.phone,
                company: formData.company || undefined,
                gstin: formData.gstin || undefined,
                creditLimit: formData.creditLimit ? parseFloat(formData.creditLimit) : undefined,
                billingAddress: {
                    street: formData.billingAddress.street,
                    city: formData.billingAddress.city,
                    state: formData.billingAddress.state,
                    zipCode: formData.billingAddress.zipCode,
                    country: formData.billingAddress.country
                },
                shippingAddress: {
                    street: formData.shippingAddress.street,
                    city: formData.shippingAddress.city,
                    state: formData.shippingAddress.state,
                    zipCode: formData.shippingAddress.zipCode,
                    country: formData.shippingAddress.country
                }
            };

            await api.put(`/customers/${params.id}`, payload);
            toast.success('Customer updated successfully');
            router.push('/customers');
        } catch (error) {
            handleError(error, 'Failed to update customer');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => router.back()}
                >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back
                </Button>
                <h1 className="text-3xl font-bold">Edit Customer</h1>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Customer Details</CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Basic Information */}
                        <div className="space-y-4">
                            <h3 className="text-lg font-semibold">Basic Information</h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="name">Name *</Label>
                                    <Input
                                        id="name"
                                        value={formData.name}
                                        onChange={(e) => handleChange('name', e.target.value)}
                                        placeholder="Customer name"
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="email">Email</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        value={formData.email}
                                        onChange={(e) => handleChange('email', e.target.value)}
                                        placeholder="customer@example.com"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="phone">Phone *</Label>
                                    <Input
                                        id="phone"
                                        value={formData.phone}
                                        onChange={(e) => handleChange('phone', e.target.value)}
                                        placeholder="+91 9876543210"
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="company">Company</Label>
                                    <Input
                                        id="company"
                                        value={formData.company}
                                        onChange={(e) => handleChange('company', e.target.value)}
                                        placeholder="Company name"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="gstin">GSTIN</Label>
                                    <Input
                                        id="gstin"
                                        value={formData.gstin}
                                        onChange={(e) => handleChange('gstin', e.target.value)}
                                        placeholder="GST Identification Number"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="creditLimit">Credit Limit</Label>
                                    <Input
                                        id="creditLimit"
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={formData.creditLimit}
                                        onChange={(e) => handleChange('creditLimit', e.target.value)}
                                        placeholder="0.00"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Billing Address */}
                        <div className="space-y-4">
                            <h3 className="text-lg font-semibold">Billing Address</h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2 space-y-2">
                                    <Label htmlFor="billingStreet">Street</Label>
                                    <Input
                                        id="billingStreet"
                                        value={formData.billingAddress.street}
                                        onChange={(e) => handleAddressChange('billingAddress', 'street', e.target.value)}
                                        placeholder="Street address"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="billingCity">City</Label>
                                    <Input
                                        id="billingCity"
                                        value={formData.billingAddress.city}
                                        onChange={(e) => handleAddressChange('billingAddress', 'city', e.target.value)}
                                        placeholder="City"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="billingState">State</Label>
                                    <Input
                                        id="billingState"
                                        value={formData.billingAddress.state}
                                        onChange={(e) => handleAddressChange('billingAddress', 'state', e.target.value)}
                                        placeholder="State"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="billingZipCode">Zip Code</Label>
                                    <Input
                                        id="billingZipCode"
                                        value={formData.billingAddress.zipCode}
                                        onChange={(e) => handleAddressChange('billingAddress', 'zipCode', e.target.value)}
                                        placeholder="Zip code"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="billingCountry">Country</Label>
                                    <Input
                                        id="billingCountry"
                                        value={formData.billingAddress.country}
                                        onChange={(e) => handleAddressChange('billingAddress', 'country', e.target.value)}
                                        placeholder="Country"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Shipping Address */}
                        <div className="space-y-4">
                            <h3 className="text-lg font-semibold">Shipping Address</h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2 space-y-2">
                                    <Label htmlFor="shippingStreet">Street</Label>
                                    <Input
                                        id="shippingStreet"
                                        value={formData.shippingAddress.street}
                                        onChange={(e) => handleAddressChange('shippingAddress', 'street', e.target.value)}
                                        placeholder="Street address"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="shippingCity">City</Label>
                                    <Input
                                        id="shippingCity"
                                        value={formData.shippingAddress.city}
                                        onChange={(e) => handleAddressChange('shippingAddress', 'city', e.target.value)}
                                        placeholder="City"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="shippingState">State</Label>
                                    <Input
                                        id="shippingState"
                                        value={formData.shippingAddress.state}
                                        onChange={(e) => handleAddressChange('shippingAddress', 'state', e.target.value)}
                                        placeholder="State"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="shippingZipCode">Zip Code</Label>
                                    <Input
                                        id="shippingZipCode"
                                        value={formData.shippingAddress.zipCode}
                                        onChange={(e) => handleAddressChange('shippingAddress', 'zipCode', e.target.value)}
                                        placeholder="Zip code"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="shippingCountry">Country</Label>
                                    <Input
                                        id="shippingCountry"
                                        value={formData.shippingAddress.country}
                                        onChange={(e) => handleAddressChange('shippingAddress', 'country', e.target.value)}
                                        placeholder="Country"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Submit Button */}
                        <div className="flex gap-4">
                            <Button
                                type="submit"
                                disabled={submitting}
                                className="bg-blue-600 hover:bg-blue-700"
                            >
                                {submitting ? 'Updating...' : 'Update Customer'}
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
