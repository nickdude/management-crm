"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Download, Mail, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';

const statusColors = {
    DRAFT: 'bg-gray-100 text-gray-800',
    SENT: 'bg-blue-100 text-blue-800',
    PAID: 'bg-green-100 text-green-800',
    OVERDUE: 'bg-red-100 text-red-800',
    CANCELLED: 'bg-orange-100 text-orange-800'
};

const paymentStatusColors = {
    UNPAID: 'bg-yellow-100 text-yellow-800',
    PAID: 'bg-green-100 text-green-800'
};

export default function InvoiceDetailPage() {
    const router = useRouter();
    const params = useParams();
    const { id } = params || {};
    const { handleError } = useApiErrorHandler();

    const [invoice, setInvoice] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (id) {
            fetchInvoice();
        }
    }, [id]);

    const fetchInvoice = async () => {
        try {
            const res = await api.get(`/invoices/${id}`);
            // Invoice API returns { success: true, data: invoiceObject } directly
            const payload = res?.data?.data || res?.data || null;
            setInvoice(payload);
        } catch (error) {
            handleError(error, 'Failed to load invoice');
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR'
        }).format(amount || 0);
    };

    const formatDate = (date) => {
        if (!date) return '-';
        return new Date(date).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    };

    const handleDownloadPDF = async () => {
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1'}/invoices/${id}/pdf`, {
                headers: {
                    'Authorization': `Bearer ${sessionStorage.getItem('accessToken')}`
                }
            });

            if (!response.ok) {
                throw new Error('Failed to download PDF');
            }

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `invoice-${invoice.invoiceNumber}.pdf`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
            toast.success('PDF downloaded successfully');
        } catch (error) {
            console.error('Download PDF error:', error);
            toast.error('Failed to download PDF');
        }
    };

    const handleShareWhatsApp = async () => {
        const phone = invoice.customer?.phone?.replace(/[^0-9]/g, '');
        if (!phone) {
            toast.error('Customer phone number not available');
            return;
        }

        const message = `Hi ${invoice.customer?.name || 'there'},\n\nYour invoice #${invoice.invoiceNumber} for ${formatCurrency(invoice.total)} is ready.\n\nDue Date: ${formatDate(invoice.dueDate)}\nBalance Due: ${formatCurrency(invoice.total - (invoice.paidAmount || 0))}\n\nThank you!`;
        const encodedMessage = encodeURIComponent(message);
        const whatsappUrl = `https://wa.me/${phone}?text=${encodedMessage}`;

        window.open(whatsappUrl, '_blank');
    };

    const handleSendEmail = () => {
        const email = invoice.customer?.email;
        if (!email) {
            toast.error('Customer email not available');
            return;
        }

        const subject = `Invoice #${invoice.invoiceNumber}`;
        const body = `Dear ${invoice.customer?.name || 'Customer'},\n\nPlease find attached your invoice #${invoice.invoiceNumber} for ${formatCurrency(invoice.total)}.\n\nDue Date: ${formatDate(invoice.dueDate)}\nBalance Due: ${formatCurrency(invoice.total - (invoice.paidAmount || 0))}\n\nPlease make payment at your earliest convenience.\n\nBest regards`;

        window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            </div>
        );
    }

    if (!invoice) {
        return (
            <div className="space-y-4">
                <Button variant="ghost" onClick={() => router.back()}>
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back
                </Button>
                <Card>
                    <CardContent className="py-8 text-center text-gray-600">
                        Invoice not found.
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="sm" onClick={() => router.push('/invoices')}>
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold">Invoice #{invoice.invoiceNumber || ''}</h1>
                        <p className="text-gray-600 mt-1">{invoice.customer?.name || 'Customer'} {invoice.customer?.email ? `(${invoice.customer.email})` : ''}</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Badge className={statusColors[invoice.status] || ''}>{invoice.status}</Badge>
                    <Badge className={paymentStatusColors[invoice.paymentStatus] || ''}>{invoice.paymentStatus}</Badge>
                    <Button size="sm" variant="outline" onClick={handleDownloadPDF} title="Download PDF">
                        <Download className="h-4 w-4 mr-2" />
                        PDF
                    </Button>
                    <Button size="sm" variant="outline" onClick={handleShareWhatsApp} title="Share on WhatsApp">
                        <MessageCircle className="h-4 w-4 mr-2" />
                        WhatsApp
                    </Button>
                    <Button size="sm" variant="outline" onClick={handleSendEmail} title="Send via Email">
                        <Mail className="h-4 w-4 mr-2" />
                        Email
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => router.push(`/invoices/${id}/edit`)}>Edit</Button>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-gray-700">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        <div>
                            <p className="text-gray-500">Customer</p>
                            <p className="font-semibold">{invoice.customer?.name || 'N/A'}</p>
                            <p className="text-gray-500">{invoice.customer?.email || ''}</p>
                        </div>
                        <div>
                            <p className="text-gray-500">Invoice Date</p>
                            <p className="font-semibold">{formatDate(invoice.invoiceDate)}</p>
                        </div>
                        <div>
                            <p className="text-gray-500">Due Date</p>
                            <p className="font-semibold">{formatDate(invoice.dueDate)}</p>
                        </div>
                    </div>
                    {invoice.notes ? (
                        <div>
                            <p className="text-gray-500">Notes</p>
                            <p>{invoice.notes}</p>
                        </div>
                    ) : null}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Items</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b">
                                    <th className="text-left p-3">Description</th>
                                    <th className="text-left p-3">Qty</th>
                                    <th className="text-left p-3">Unit Price</th>
                                    <th className="text-left p-3">Discount</th>
                                    <th className="text-left p-3">Tax %</th>
                                    <th className="text-left p-3">Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(invoice.items || []).map((item) => (
                                    <tr key={item.id} className="border-b">
                                        <td className="p-3">{item.description}</td>
                                        <td className="p-3">{item.quantity}</td>
                                        <td className="p-3">{formatCurrency(item.unitPrice)}</td>
                                        <td className="p-3">{item.discount || 0}%</td>
                                        <td className="p-3">{item.taxRate || 0}%</td>
                                        <td className="p-3">{formatCurrency(item.total)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardContent className="flex flex-col md:flex-row justify-end gap-6 text-sm">
                    <div>
                        <p className="text-gray-500">Subtotal</p>
                        <p className="font-semibold">{formatCurrency(invoice.subtotal)}</p>
                    </div>
                    <div>
                        <p className="text-gray-500">Tax</p>
                        <p className="font-semibold">{formatCurrency(invoice.taxAmount)}</p>
                    </div>
                    <div>
                        <p className="text-gray-500">Total</p>
                        <p className="font-semibold text-lg">{formatCurrency(invoice.total)}</p>
                    </div>
                    <div>
                        <p className="text-gray-500">Paid</p>
                        <p className="font-semibold">{formatCurrency(invoice.paidAmount)}</p>
                    </div>
                    <div>
                        <p className="text-gray-500">Due</p>
                        <p className="font-semibold text-lg">{formatCurrency(invoice.dueAmount)}</p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
