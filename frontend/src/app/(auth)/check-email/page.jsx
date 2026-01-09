"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { Mail, ArrowLeft } from 'lucide-react';
import api from '@/lib/api';

export default function CheckEmailPage() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const savedEmail = sessionStorage.getItem('email');
        if (savedEmail) {
            setEmail(savedEmail);
        }
    }, []);

    const handleResendEmail = async () => {
        if (!email) {
            toast.error('Email not found');
            return;
        }

        try {
            setLoading(true);
            await api.post('/auth/resend-verification', { email });
            toast.success('Verification email resent. Please check your inbox.');
        } catch (err) {
            toast.error(err.message || 'Failed to resend verification email');
        } finally {
            setLoading(false);
        }
    };

    const handleBackToLogin = () => {
        sessionStorage.clear();
        router.push('/login');
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-12">
            <Toaster />
            <Card className="w-full max-w-md">
                <CardHeader className="space-y-1 text-center">
                    <div className="flex justify-center mb-4">
                        <div className="rounded-full bg-blue-100 p-3">
                            <Mail className="h-6 w-6 text-blue-600" />
                        </div>
                    </div>
                    <CardTitle className="text-2xl font-bold">Check your email</CardTitle>
                    <CardDescription>
                        We've sent a verification link to {email || 'your email'}
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-2">
                        <p className="text-sm font-medium text-blue-900">What to do next:</p>
                        <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
                            <li>Check your inbox for the verification email</li>
                            <li>Click the verification link in the email</li>
                            <li>Your account will be activated immediately</li>
                        </ol>
                    </div>

                    <div className="space-y-3">
                        <p className="text-sm text-gray-600 text-center">
                            Didn't receive the email? Check your spam folder or request a new link.
                        </p>
                        <Button
                            variant="outline"
                            className="w-full"
                            onClick={handleResendEmail}
                            disabled={loading}
                        >
                            {loading ? 'Sending...' : 'Resend verification email'}
                        </Button>
                    </div>

                    <Button
                        variant="ghost"
                        className="w-full text-gray-600 hover:text-gray-900"
                        onClick={handleBackToLogin}
                    >
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to login
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}
