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
    VIEWED: 'bg-purple-100 text-purple-800',
    ACCEPTED: 'bg-green-100 text-green-800',
    REJECTED: 'bg-red-100 text-red-800',
    EXPIRED: 'bg-orange-100 text-orange-800',
    CONVERTED: 'bg-emerald-100 text-emerald-800'
};

export default function QuotationDetailPage() {
    const router = useRouter();
    const params = useParams();
    const { id } = params || {};
    const { handleError } = useApiErrorHandler();

    const [quotation, setQuotation] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (id) {
            fetchQuotation();
        }
    }, [id]);

    const fetchQuotation = async () => {
        try {
            const res = await api.get(`/quotations/${id}`);
            const payload = res?.data?.data?.quotation || res?.data?.quotation || res?.data || res || null;
            setQuotation(payload);
        } catch (error) {
            handleError(error, 'Failed to load quotation');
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
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1'}/quotations/${id}/pdf`, {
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
            a.download = `quotation-${quotation.quotationNumber}.pdf`;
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
        const phone = quotation.customer?.phone?.replace(/[^0-9]/g, '');
        if (!phone) {
            toast.error('Customer phone number not available');
            return;
        }

        const message = `Hi ${quotation.customer?.name || 'there'},\n\nPlease find your quotation #${quotation.quotationNumber} for ${formatCurrency(quotation.total)}.\n\nValid until: ${formatDate(quotation.validUntil)}\n\nThank you!`;
        const encodedMessage = encodeURIComponent(message);
        const whatsappUrl = `https://wa.me/${phone}?text=${encodedMessage}`;

        window.open(whatsappUrl, '_blank');
    };

    const handleSendEmail = () => {
        const email = quotation.customer?.email;
        if (!email) {
            toast.error('Customer email not available');
            return;
        }

        const subject = `Quotation #${quotation.quotationNumber}`;
        const body = `Dear ${quotation.customer?.name || 'Customer'},\n\nPlease find attached your quotation #${quotation.quotationNumber} for ${formatCurrency(quotation.total)}.\n\nValid until: ${formatDate(quotation.validUntil)}\n\nBest regards`;

        window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            </div>
        );
    }

    if (!quotation) {
        return (
            <div className="space-y-4">
                <Button variant="ghost" onClick={() => router.back()}>
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back
                </Button>
                <Card>
                    <CardContent className="py-8 text-center text-gray-600">
                        Quotation not found.
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="sm" onClick={() => router.push('/quotations')}>
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold">Quotation #{quotation.quotationNumber || ''}</h1>
                        <p className="text-gray-600 mt-1">{quotation.customer?.name || 'Customer'} {quotation.customer?.email ? `(${quotation.customer.email})` : ''}</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Badge className={statusColors[quotation.status] || ''}>{quotation.status}</Badge>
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
                    <Button size="sm" variant="outline" onClick={() => router.push(`/quotations/${id}/edit`)}>Edit</Button>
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
                            <p className="font-semibold">{quotation.customer?.name || 'N/A'}</p>
                            <p className="text-gray-500">{quotation.customer?.email || ''}</p>
                        </div>
                        <div>
                            <p className="text-gray-500">Valid Until</p>
                            <p className="font-semibold">{formatDate(quotation.validUntil)}</p>
                        </div>
                        <div>
                            <p className="text-gray-500">Created</p>
                            <p className="font-semibold">{formatDate(quotation.createdAt)}</p>
                        </div>
                    </div>
                    {quotation.notes ? (
                        <div>
                            <p className="text-gray-500">Notes</p>
                            <p>{quotation.notes}</p>
                        </div>
                    ) : null}
                    {quotation.termsConditions ? (
                        <div>
                            <p className="text-gray-500">Terms & Conditions</p>
                            <p>{quotation.termsConditions}</p>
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
                                {(quotation.items || []).map((item) => (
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
                        <p className="font-semibold">{formatCurrency(quotation.subtotal)}</p>
                    </div>
                    <div>
                        <p className="text-gray-500">Tax</p>
                        <p className="font-semibold">{formatCurrency(quotation.taxAmount)}</p>
                    </div>
                    <div>
                        <p className="text-gray-500">Total</p>
                        <p className="font-semibold text-lg">{formatCurrency(quotation.total)}</p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
