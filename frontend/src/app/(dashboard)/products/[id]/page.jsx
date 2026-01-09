"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Edit } from 'lucide-react';
import { toast } from 'sonner';

export default function ProductDetailPage() {
    const router = useRouter();
    const params = useParams();
    const { id } = params || {};
    const { handleError } = useApiErrorHandler();

    const [loading, setLoading] = useState(true);
    const [product, setProduct] = useState(null);

    useEffect(() => {
        if (id) fetchProduct();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const fetchProduct = async () => {
        try {
            setLoading(true);
            const res = await api.get(`/products/${id}`);
            const payload = res?.data || res || null;
            setProduct(payload);
        } catch (error) {
            handleError(error, 'Failed to load product');
        } finally {
            setLoading(false);
        }
    };

    const renderStock = (p) => {
        const stocks = p?.stocks || [];
        if (!stocks.length) return <p className="text-sm text-gray-600">No stock entries</p>;
        return (
            <div className="space-y-3">
                {stocks.map((s) => (
                    <div key={`${s.warehouseId}-${s.batchNumber || ''}-${s.serialNumber || ''}`} className="border rounded-md p-3">
                        <div className="flex flex-wrap gap-4 text-sm">
                            <span className="font-semibold">Warehouse:</span> <span>{s.warehouse?.name || s.warehouseId}</span>
                            <span className="font-semibold">Quantity:</span> <span>{s.quantity}</span>
                            <span className="font-semibold">Reserved:</span> <span>{s.reserved}</span>
                            <span className="font-semibold">Available:</span> <span>{s.available}</span>
                        </div>
                        {(s.batchNumber || s.serialNumber || s.expiryDate) && (
                            <div className="flex flex-wrap gap-4 text-xs text-gray-600 mt-2">
                                {s.batchNumber && <span>Batch: {s.batchNumber}</span>}
                                {s.serialNumber && <span>Serial: {s.serialNumber}</span>}
                                {s.expiryDate && <span>Expiry: {s.expiryDate.split('T')[0]}</span>}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        );
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            </div>
        );
    }

    if (!product) {
        return (
            <div className="space-y-4">
                <Button variant="ghost" size="sm" onClick={() => router.back()}>
                    <ArrowLeft className="h-4 w-4 mr-2" /> Back
                </Button>
                <p className="text-red-600">Product not found.</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="sm" onClick={() => router.back()}>
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back
                    </Button>
                    <h1 className="text-3xl font-bold">Product Details</h1>
                </div>
                <Button onClick={() => router.push(`/products/${id}/edit`)}>
                    <Edit className="h-4 w-4 mr-2" /> Edit
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>{product.name}</CardTitle>
                    <p className="text-sm text-gray-600">SKU: {product.sku}</p>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <Label className="text-xs uppercase text-gray-500">Barcode</Label>
                            <p className="font-semibold">{product.barcode || '-'}</p>
                        </div>
                        <div>
                            <Label className="text-xs uppercase text-gray-500">Category</Label>
                            <p className="font-semibold">{product.category?.name || 'Unassigned'}</p>
                        </div>
                        <div>
                            <Label className="text-xs uppercase text-gray-500">Status</Label>
                            <p className="font-semibold">{product.isActive ? 'Active' : 'Inactive'}</p>
                        </div>
                        <div>
                            <Label className="text-xs uppercase text-gray-500">Track Inventory</Label>
                            <p className="font-semibold">{product.trackInventory ? 'Yes' : 'No'}</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <Label className="text-xs uppercase text-gray-500">MRP</Label>
                            <p className="font-semibold">₹{Number(product.mrp || 0).toFixed(2)}</p>
                        </div>
                        <div>
                            <Label className="text-xs uppercase text-gray-500">Cost Price</Label>
                            <p className="font-semibold">₹{Number(product.costPrice || 0).toFixed(2)}</p>
                        </div>
                        <div>
                            <Label className="text-xs uppercase text-gray-500">Selling Price</Label>
                            <p className="font-semibold">₹{Number(product.sellingPrice || 0).toFixed(2)}</p>
                        </div>
                        <div>
                            <Label className="text-xs uppercase text-gray-500">Discount Price</Label>
                            <p className="font-semibold">{product.discountPrice != null ? `₹${Number(product.discountPrice).toFixed(2)}` : '-'}</p>
                        </div>
                        <div>
                            <Label className="text-xs uppercase text-gray-500">Tax Rate</Label>
                            <p className="font-semibold">{Number(product.taxRate || 0)}%</p>
                        </div>
                        <div>
                            <Label className="text-xs uppercase text-gray-500">HSN / SAC</Label>
                            <p className="font-semibold">{product.hsnCode || '-'}</p>
                        </div>
                    </div>

                    <div>
                        <Label className="text-xs uppercase text-gray-500">Description</Label>
                        <p className="mt-1 text-sm text-gray-700 whitespace-pre-wrap">{product.description || '—'}</p>
                    </div>

                    {product.trackInventory && (
                        <div className="space-y-2">
                            <Label className="text-xs uppercase text-gray-500">Stock by Warehouse</Label>
                            {renderStock(product)}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
