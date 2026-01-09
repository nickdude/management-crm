"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import { usePermissions } from '@/hooks/usePermissions';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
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
import { ArrowLeft, Edit, Plus, Search, Eye, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';

export default function ProductsPage() {
    const router = useRouter();
    const { handleError } = useApiErrorHandler();
    const { hasPermission, hasAnyPermission } = usePermissions();
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [warehouses, setWarehouses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ search: '', categoryId: 'all', warehouseId: 'all' });
    const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
    const [hasProductsPermission, setHasProductsPermission] = useState(true);

    useEffect(() => {
        fetchLookups();
    }, []);

    useEffect(() => {
        const canAccess = hasAnyPermission('products');
        setHasProductsPermission(canAccess);
        if (!canAccess) {
            toast.error('You do not have permission to view products. Please contact your administrator.');
        }
    }, [hasAnyPermission]);

    useEffect(() => {
        if (hasProductsPermission) {
            fetchProducts(1);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filters.search, filters.categoryId, filters.warehouseId, hasProductsPermission]);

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

    const fetchProducts = async (page = 1) => {
        try {
            setLoading(true);
            const params = new URLSearchParams({
                page,
                limit: pagination.limit,
                ...(filters.search && { search: filters.search }),
                ...(filters.categoryId !== 'all' && { categoryId: filters.categoryId }),
                ...(filters.warehouseId !== 'all' && { warehouseId: filters.warehouseId })
            });
            const res = await api.get(`/products?${params.toString()}`);
            const list = res?.data || [];
            setProducts(Array.isArray(list) ? list : []);
            if (res?.pagination) {
                setPagination(res.pagination);
            }
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to view products. Please contact your administrator.',
                default: 'Failed to fetch products'
            });
            setProducts([]);
        } finally {
            setLoading(false);
        }
    };

    const handlePageChange = (page) => {
        setPagination((prev) => ({ ...prev, page }));
        fetchProducts(page);
    };

    const renderStock = (product) => {
        const summary = product.stockSummary || { totalQuantity: 0, totalReserved: 0, totalAvailable: 0 };
        return (
            <div className="flex flex-col text-sm">
                <span>Qty: {summary.totalQuantity}</span>
                <span>Reserved: {summary.totalReserved}</span>
                <span className="font-semibold">Available: {summary.totalAvailable}</span>
            </div>
        );
    };

    const handleDelete = async (id) => {
        const confirmed = window.confirm('Deactivate this product?');
        if (!confirmed) return;
        try {
            await api.delete(`/products/${id}`);
            toast.success('Product deactivated');
            fetchProducts(pagination.page);
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to delete products.',
                default: 'Failed to delete product'
            });
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold">Products</h1>
                    <p className="text-gray-600 mt-1">Manage your product inventory</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => router.push('/warehouses')}>
                        Warehouses
                    </Button>
                    <Button variant="outline" onClick={() => router.push('/categories')}>
                        Categories
                    </Button>
                    <Button
                        variant="outline"
                        onClick={() => router.push('/products/import')}
                        disabled={!hasPermission('products', 'create')}
                    >
                        <Upload className="h-4 w-4 mr-2" />
                        Import
                    </Button>
                    <Button onClick={() => router.push('/products/new')} disabled={!hasPermission('products', 'create')}>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Product
                    </Button>
                </div>
            </div>
            {!hasProductsPermission ? (
                <Card>
                    <CardContent className="pt-6">
                        <div className="text-center py-12">
                            <p className="text-lg text-gray-600">You do not have permission to view products.</p>
                            <p className="text-sm text-gray-500 mt-2">Please contact your administrator.</p>
                        </div>
                    </CardContent>
                </Card>
            ) : (
                <>
                    {/* Filters */}
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle>Filters</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="space-y-1">
                                    <Label htmlFor="search" className="text-sm font-medium">Search</Label>
                                    <div className="relative">
                                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                        <Input
                                            id="search"
                                            placeholder="Search by name, SKU..."
                                            value={filters.search}
                                            onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                                            className="pl-9 w-full"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="category" className="text-sm font-medium">Category</Label>
                                    <Select
                                        value={filters.categoryId}
                                        onValueChange={(value) => setFilters((prev) => ({ ...prev, categoryId: value }))}
                                    >
                                        <SelectTrigger id="category" className="h-10 w-full">
                                            <SelectValue placeholder="All categories" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All categories</SelectItem>
                                            {categories.map((cat) => (
                                                <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="warehouse" className="text-sm font-medium">Warehouse</Label>
                                    <Select
                                        value={filters.warehouseId}
                                        onValueChange={(value) => setFilters((prev) => ({ ...prev, warehouseId: value }))}
                                    >
                                        <SelectTrigger id="warehouse" className="h-10 w-full">
                                            <SelectValue placeholder="All warehouses" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All warehouses</SelectItem>
                                            {warehouses.map((w) => (
                                                <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Products Table */}
                    {loading ? (
                        <div className="flex justify-center items-center h-64">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                        </div>
                    ) : products.length === 0 ? (
                        <Card>
                            <CardContent className="text-center py-12">
                                <p className="text-gray-600 mb-4">No products found</p>
                                <Button onClick={() => router.push('/products/new')} disabled={!hasPermission('products', 'create')}>
                                    <Plus className="h-4 w-4 mr-2" />
                                    Create First Product
                                </Button>
                            </CardContent>
                        </Card>
                    ) : (
                        <Card>
                            <CardContent className="p-0">
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead>
                                            <tr className="border-b">
                                                <th className="text-left p-4 font-semibold">Product</th>
                                                <th className="text-left p-4 font-semibold">SKU</th>
                                                <th className="text-left p-4 font-semibold">Category</th>
                                                <th className="text-left p-4 font-semibold">Pricing</th>
                                                <th className="text-left p-4 font-semibold">Stock</th>
                                                <th className="text-left p-4 font-semibold">Status</th>
                                                <th className="text-left p-4 font-semibold">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {products.map((product) => (
                                                <tr key={product.id} className="border-b hover:bg-muted/50">
                                                    <td className="p-4">
                                                        <div className="font-semibold">{product.name}</div>
                                                        <div className="text-sm text-gray-600 line-clamp-2">{product.description || '-'}</div>
                                                    </td>
                                                    <td className="p-4 text-sm">{product.sku}</td>
                                                    <td className="p-4 text-sm">{product.category?.name || '-'}</td>
                                                    <td className="p-4 text-sm">
                                                        <div>MRP: ₹{Number(product.mrp || 0).toFixed(2)}</div>
                                                        <div>Cost: ₹{Number(product.costPrice || 0).toFixed(2)}</div>
                                                        <div>Sell: ₹{Number(product.sellingPrice || 0).toFixed(2)}</div>
                                                    </td>
                                                    <td className="p-4">{renderStock(product)}</td>
                                                    <td className="p-4">
                                                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${product.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-700'}`}>
                                                            {product.isActive ? 'Active' : 'Inactive'}
                                                        </span>
                                                    </td>
                                                    <td className="p-4">
                                                        <div className="flex gap-2">
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                onClick={() => router.push(`/products/${product.id}`)}
                                                                disabled={!hasPermission('products', 'read')}
                                                                title={!hasPermission('products', 'read') ? 'No permission' : 'View product'}
                                                            >
                                                                <Eye className="h-4 w-4" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                onClick={() => router.push(`/products/${product.id}/edit`)}
                                                                disabled={!hasPermission('products', 'update')}
                                                                title={!hasPermission('products', 'update') ? 'No permission' : 'Edit product'}
                                                            >
                                                                <Edit className="h-4 w-4" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                onClick={() => handleDelete(product.id)}
                                                                disabled={!hasPermission('products', 'delete')}
                                                                title={!hasPermission('products', 'delete') ? 'No permission' : 'Delete product'}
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

                                {/* Pagination */}
                                {pagination.pages > 1 && (
                                    <div className="flex justify-between items-center p-4 border-t text-sm">
                                        <span>
                                            Page {pagination.page} of {pagination.pages} ({pagination.total} products)
                                        </span>
                                        <div className="flex gap-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                disabled={pagination.page === 1}
                                                onClick={() => handlePageChange(pagination.page - 1)}
                                            >
                                                Previous
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                disabled={pagination.page === pagination.pages}
                                                onClick={() => handlePageChange(pagination.page + 1)}
                                            >
                                                Next
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    )}
                </>
            )}
        </div>
    );
}
