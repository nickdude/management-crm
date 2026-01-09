'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Upload, Download, AlertCircle, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

export default function ProductImportPage() {
    const router = useRouter();
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [preview, setPreview] = useState(null);
    const [importResult, setImportResult] = useState(null);

    const downloadTemplate = () => {
        const headers = ['name', 'sku', 'description', 'mrp', 'costPrice', 'sellingPrice', 'discountPrice', 'hsnCode', 'taxRate', 'barcode', 'minStockLevel', 'trackInventory', 'isActive'];
        const sampleData = [
            ['Laptop Dell XPS 15', 'DELL-XPS-15', 'High performance laptop', '150000', '120000', '135000', '130000', '84713020', '18', 'BAR001', '5', 'true', 'true'],
            ['Wireless Mouse Logitech', 'LOG-M185', 'Wireless optical mouse', '500', '300', '450', '', '85176200', '18', 'BAR002', '10', 'true', 'true'],
        ];

        const csvContent = [
            headers.join(','),
            ...sampleData.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'product-template.csv';
        a.click();
        window.URL.revokeObjectURL(url);
    };

    const handleFileChange = async (e) => {
        const selectedFile = e.target.files?.[0];
        if (!selectedFile) return;

        setFile(selectedFile);
        setPreview(null);
        setImportResult(null);

        // Preview the file
        try {
            const text = await selectedFile.text();
            const lines = text.split('\n').slice(0, 6); // First 5 data rows + header
            setPreview(lines);
        } catch (error) {
            toast.error('Failed to read file');
        }
    };

    const handleImport = async () => {
        if (!file) {
            toast.error('Please select a file');
            return;
        }

        try {
            setLoading(true);
            const formData = new FormData();
            formData.append('file', file);

            const response = await api.post('/products/import', formData);

            setImportResult(response);

            if (response.success) {
                const imported = response.data?.importedCount || 0;
                const failed = response.data?.failedCount || 0;

                if (imported > 0 && failed === 0) {
                    toast.success(`Successfully imported all ${imported} products`);
                } else if (imported > 0 && failed > 0) {
                    toast.warning(`Imported ${imported} products, ${failed} failed`);
                } else if (imported === 0 && failed > 0) {
                    toast.error(`Import failed: ${failed} products could not be imported`);
                } else {
                    toast.info('No products were imported');
                }
            } else {
                toast.error(response.message || 'Import failed');
            }
        } catch (error) {
            console.error('Import error:', error);
            toast.error(error.message || 'Failed to import products');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => router.back()}
                >
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                    <h1 className="text-3xl font-bold">Import Products</h1>
                    <p className="text-gray-600 mt-1">Upload bulk products from XLS or CSV file</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Upload Section */}
                <div className="lg:col-span-2 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Upload File</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-gray-400 transition">
                                <input
                                    type="file"
                                    accept=".csv,.xls,.xlsx"
                                    onChange={handleFileChange}
                                    disabled={loading}
                                    className="hidden"
                                    id="file-input"
                                />
                                <label htmlFor="file-input" className="cursor-pointer">
                                    <Upload className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                                    <p className="text-lg font-medium">
                                        {file ? file.name : 'Click to upload or drag and drop'}
                                    </p>
                                    <p className="text-sm text-gray-500 mt-1">
                                        CSV or XLS files supported
                                    </p>
                                </label>
                            </div>

                            {preview && (
                                <div className="mt-6">
                                    <h3 className="font-semibold mb-3">Preview (first 5 rows)</h3>
                                    <div className="overflow-x-auto bg-gray-50 rounded-lg p-3">
                                        <pre className="text-xs whitespace-pre-wrap">{preview.join('\n')}</pre>
                                    </div>
                                </div>
                            )}

                            <div className="flex gap-3">
                                <Button
                                    onClick={handleImport}
                                    disabled={!file || loading}
                                    className="flex-1"
                                >
                                    {loading ? 'Importing...' : 'Import Products'}
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        setFile(null);
                                        setPreview(null);
                                        setImportResult(null);
                                    }}
                                    disabled={loading}
                                >
                                    Clear
                                </Button>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Import Results */}
                    {importResult && (
                        <Card className={importResult.success ? 'border-green-200' : 'border-red-200'}>
                            <CardHeader>
                                <div className="flex items-center gap-2">
                                    {importResult.success ? (
                                        <>
                                            <CheckCircle2 className="h-5 w-5 text-green-600" />
                                            <CardTitle className="text-green-700">Import Successful</CardTitle>
                                        </>
                                    ) : (
                                        <>
                                            <AlertCircle className="h-5 w-5 text-red-600" />
                                            <CardTitle className="text-red-700">Import Failed</CardTitle>
                                        </>
                                    )}
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-3 gap-4">
                                    <div className="bg-blue-50 p-4 rounded-lg">
                                        <p className="text-sm text-gray-600">Total Processed</p>
                                        <p className="text-2xl font-bold text-blue-700">{importResult.data?.totalProcessed || 0}</p>
                                    </div>
                                    <div className="bg-green-50 p-4 rounded-lg">
                                        <p className="text-sm text-gray-600">Imported</p>
                                        <p className="text-2xl font-bold text-green-700">{importResult.data?.importedCount || 0}</p>
                                    </div>
                                    <div className="bg-red-50 p-4 rounded-lg">
                                        <p className="text-sm text-gray-600">Failed</p>
                                        <p className="text-2xl font-bold text-red-700">{importResult.data?.failedCount || 0}</p>
                                    </div>
                                </div>

                                {importResult.data?.errors && importResult.data.errors.length > 0 && (
                                    <div className="mt-4">
                                        <h4 className="font-semibold mb-2 text-red-700">Errors:</h4>
                                        <div className="space-y-2 max-h-48 overflow-y-auto">
                                            {importResult.data.errors.map((error, idx) => (
                                                <div key={idx} className="text-sm bg-red-50 p-2 rounded border border-red-200">
                                                    <span className="font-medium">Row {error.row}:</span> {error.message}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <Button
                                    className="w-full"
                                    onClick={() => router.push('/products')}
                                >
                                    View Imported Products
                                </Button>
                            </CardContent>
                        </Card>
                    )}
                </div>

                {/* Instructions */}
                <Card>
                    <CardHeader>
                        <CardTitle>Instructions</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <h4 className="font-semibold mb-2">File Format</h4>
                            <ul className="text-sm space-y-1 text-gray-600">
                                <li>• CSV or Excel (.xls, .xlsx)</li>
                                <li>• First row must be headers</li>
                                <li>• Max 5000 rows per file</li>
                            </ul>
                        </div>

                        <div>
                            <h4 className="font-semibold mb-2">Required Columns</h4>
                            <ul className="text-sm space-y-1 text-gray-600">
                                <li>• name (required)</li>
                                <li>• sku (required, unique)</li>
                                <li>• mrp (required)</li>
                                <li>• sellingPrice (required)</li>
                            </ul>
                        </div>

                        <div>
                            <h4 className="font-semibold mb-2">Optional Columns</h4>
                            <ul className="text-sm space-y-1 text-gray-600">
                                <li>• description</li>
                                <li>• costPrice</li>
                                <li>• discountPrice</li>
                                <li>• hsnCode</li>
                                <li>• taxRate (default: 0)</li>
                                <li>• barcode</li>
                                <li>• minStockLevel (default: 0)</li>
                                <li>• trackInventory (true/false)</li>
                                <li>• isActive (true/false)</li>
                            </ul>
                        </div>

                        <Button
                            variant="outline"
                            className="w-full"
                            onClick={downloadTemplate}
                        >
                            <Download className="h-4 w-4 mr-2" />
                            Download Template
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
