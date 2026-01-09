"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

export default function NewProductPage() {
    const router = useRouter();
    const { handleError } = useApiErrorHandler();
    const [loading, setLoading] = useState(false);
    const [categories, setCategories] = useState([]);
    const [warehouses, setWarehouses] = useState([]);
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        sku: '',
        barcode: '',
        categoryId: 'none',
        mrp: 0,
        costPrice: 0,
        sellingPrice: 0,
        discountPrice: '',
        hsnCode: '',
        taxRate: 0,
        trackInventory: true,
        minStockLevel: 0,
        images: [],
        stocks: [
            { warehouseId: '', quantity: 0, reserved: 0, batchNumber: '', serialNumber: '', expiryDate: '' }
        ]
    });

    useEffect(() => {
        fetchLookups();
    }, []);

    const fetchLookups = async () => {
        try {
            const [catRes, whRes] = await Promise.all([
                api.get('/categories'),
                api.get('/warehouses')
            ]);
            setCategories(catRes?.data || []);
            setWarehouses(whRes?.data || []);
        } catch (error) {
            // Silently fail for lookups - not critical
        }
    };

    const handleChange = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const handleStockChange = (index, field, value) => {
        const updated = [...formData.stocks];
        updated[index] = { ...updated[index], [field]: value };
        setFormData((prev) => ({ ...prev, stocks: updated }));
    };

    const addStockRow = () => {
        setFormData((prev) => ({
            ...prev,
            stocks: [...prev.stocks, { warehouseId: '', quantity: 0, reserved: 0, batchNumber: '', serialNumber: '', expiryDate: '' }]
        }));
    };

    const removeStockRow = (index) => {
        if (formData.stocks.length === 1) return;
        setFormData((prev) => ({ ...prev, stocks: prev.stocks.filter((_, i) => i !== index) }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.name || !formData.sku) {
            toast.error('Name and SKU are required');
            return;
        }

        if (formData.trackInventory) {
            for (const stock of formData.stocks) {
                if (!stock.warehouseId) {
                    toast.error('Select a warehouse for each stock row');
                    return;
                }
            }
        }

        try {
            setLoading(true);
            const payload = {
                name: formData.name,
                description: formData.description || undefined,
                sku: formData.sku,
                barcode: formData.barcode || undefined,
                categoryId: formData.categoryId === 'none' ? undefined : formData.categoryId,
                mrp: parseFloat(formData.mrp) || 0,
                costPrice: parseFloat(formData.costPrice) || 0,
                sellingPrice: parseFloat(formData.sellingPrice) || 0,
                discountPrice: formData.discountPrice === '' ? null : parseFloat(formData.discountPrice),
                hsnCode: formData.hsnCode || undefined,
                taxRate: parseFloat(formData.taxRate) || 0,
                trackInventory: formData.trackInventory,
                minStockLevel: parseInt(formData.minStockLevel || 0, 10),
                images: formData.images,
                stocks: formData.trackInventory
                    ? formData.stocks.map((s) => ({
                        warehouseId: s.warehouseId,
                        quantity: parseFloat(s.quantity) || 0,
                        reserved: parseFloat(s.reserved) || 0,
                        batchNumber: s.batchNumber || undefined,
                        serialNumber: s.serialNumber || undefined,
                        expiryDate: s.expiryDate || undefined
                    }))
                    : []
            };

            await api.post('/products', payload);
            toast.success('Product created successfully');
            router.push('/products');
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to create products.',
                default: 'Failed to create product'
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="sm" onClick={() => router.back()}>
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back
                    </Button>
                    <h1 className="text-3xl font-bold">Create Product</h1>
                </div>
                <Button onClick={() => router.push('/products')} variant="outline">
                    All Products
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Product Details</CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-8">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Name *</Label>
                                <Input value={formData.name} onChange={(e) => handleChange('name', e.target.value)} placeholder="Product name" />
                            </div>
                            <div className="space-y-2">
                                <Label>SKU *</Label>
                                <Input value={formData.sku} onChange={(e) => handleChange('sku', e.target.value)} placeholder="Unique SKU" />
                            </div>
                            <div className="space-y-2">
                                <Label>Barcode</Label>
                                <Input value={formData.barcode} onChange={(e) => handleChange('barcode', e.target.value)} placeholder="Barcode / QR" />
                            </div>
                            <div className="space-y-2">
                                <Label>Category</Label>
                                <Select value={formData.categoryId} onValueChange={(value) => handleChange('categoryId', value)}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select category" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">Unassigned</SelectItem>
                                        {categories.map((cat) => (
                                            <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Description</Label>
                            <Textarea
                                value={formData.description}
                                onChange={(e) => handleChange('description', e.target.value)}
                                placeholder="Short description"
                                rows={3}
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <Label>MRP</Label>
                                <Input type="number" step="0.01" value={formData.mrp} onChange={(e) => handleChange('mrp', e.target.value)} />
                            </div>
                            <div className="space-y-2">
                                <Label>Cost Price</Label>
                                <Input type="number" step="0.01" value={formData.costPrice} onChange={(e) => handleChange('costPrice', e.target.value)} />
                            </div>
                            <div className="space-y-2">
                                <Label>Selling Price</Label>
                                <Input type="number" step="0.01" value={formData.sellingPrice} onChange={(e) => handleChange('sellingPrice', e.target.value)} />
                            </div>
                            <div className="space-y-2">
                                <Label>Discount Price</Label>
                                <Input type="number" step="0.01" value={formData.discountPrice} onChange={(e) => handleChange('discountPrice', e.target.value)} />
                            </div>
                            <div className="space-y-2">
                                <Label>Tax Rate %</Label>
                                <Input type="number" step="0.01" value={formData.taxRate} onChange={(e) => handleChange('taxRate', e.target.value)} />
                            </div>
                            <div className="space-y-2">
                                <Label>HSN / SAC</Label>
                                <Input value={formData.hsnCode} onChange={(e) => handleChange('hsnCode', e.target.value)} placeholder="HSN/SAC" />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <Label>Track Inventory</Label>
                                <label className="flex items-center space-x-2 text-sm">
                                    <input
                                        type="checkbox"
                                        checked={formData.trackInventory}
                                        onChange={(e) => handleChange('trackInventory', e.target.checked)}
                                    />
                                    <span>Enable stock tracking</span>
                                </label>
                            </div>
                            <div className="space-y-2">
                                <Label>Min Stock Level</Label>
                                <Input type="number" value={formData.minStockLevel} onChange={(e) => handleChange('minStockLevel', e.target.value)} />
                            </div>
                        </div>

                        {formData.trackInventory && (
                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <Label className="text-lg font-semibold">Stock by Warehouse</Label>
                                    <Button type="button" variant="outline" size="sm" onClick={addStockRow}>
                                        <Plus className="h-4 w-4 mr-2" />
                                        Add Row
                                    </Button>
                                </div>

                                {formData.stocks.map((stock, index) => (
                                    <div key={index} className="border rounded-lg p-4 space-y-4">
                                        <div className="flex justify-between items-start">
                                            <h3 className="font-semibold">Warehouse #{index + 1}</h3>
                                            {formData.stocks.length > 1 && (
                                                <Button variant="ghost" size="sm" onClick={() => removeStockRow(index)} className="text-red-600">
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            )}
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            <div className="space-y-2">
                                                <Label>Warehouse *</Label>
                                                <Select value={stock.warehouseId} onValueChange={(value) => handleStockChange(index, 'warehouseId', value)}>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select warehouse" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {warehouses.map((w) => (
                                                            <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                            <div className="space-y-2">
                                                <Label>Quantity</Label>
                                                <Input type="number" step="0.01" value={stock.quantity} onChange={(e) => handleStockChange(index, 'quantity', e.target.value)} />
                                            </div>
                                            <div className="space-y-2">
                                                <Label>Reserved</Label>
                                                <Input type="number" step="0.01" value={stock.reserved} onChange={(e) => handleStockChange(index, 'reserved', e.target.value)} />
                                            </div>
                                            <div className="space-y-2">
                                                <Label>Batch No.</Label>
                                                <Input value={stock.batchNumber} onChange={(e) => handleStockChange(index, 'batchNumber', e.target.value)} />
                                            </div>
                                            <div className="space-y-2">
                                                <Label>Serial No.</Label>
                                                <Input value={stock.serialNumber} onChange={(e) => handleStockChange(index, 'serialNumber', e.target.value)} />
                                            </div>
                                            <div className="space-y-2">
                                                <Label>Expiry</Label>
                                                <Input type="date" value={stock.expiryDate} onChange={(e) => handleStockChange(index, 'expiryDate', e.target.value)} />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="flex gap-4">
                            <Button type="submit" disabled={loading} className="bg-blue-600 hover:bg-blue-700">
                                {loading ? 'Creating...' : 'Create Product'}
                            </Button>
                            <Button type="button" variant="outline" onClick={() => router.back()}>
                                Cancel
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
