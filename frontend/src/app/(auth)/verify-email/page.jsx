"use client";
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';

export default function VerifyEmailPage() {
    const router = useRouter();
    const params = useSearchParams();
    const [token, setToken] = useState('');
    const [verifying, setVerifying] = useState(false);

    useEffect(() => {
        const t = params.get('token') || sessionStorage.getItem('verificationToken') || '';
        setToken(t);
    }, [params]);

    async function verify() {
        setVerifying(true);
        try {
            await api.post('/auth/verify-email', { token });
            toast.success('Email verified successfully!');
            setTimeout(() => router.push('/login'), 1500);
        } catch (err) {
            toast.error(err.message);
        } finally {
            setVerifying(false);
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-12">
            <Toaster />
            <Card className="w-full max-w-md">
                <CardHeader className="space-y-1 text-center">
                    <CardTitle className="text-2xl font-bold">Verify Email</CardTitle>
                    <CardDescription>
                        Click the button below to verify your email address
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <Button
                        onClick={verify}
                        disabled={!token || verifying}
                        className="w-full"
                        size="lg"
                    >
                        {verifying ? 'Verifying…' : 'Verify Email'}
                    </Button>
                    {!token && (
                        <p className="text-sm text-center text-destructive">
                            No verification token found. Please check your email.
                        </p>
                    )}
                    <div className="text-sm text-center text-muted-foreground">
                        <a href="/login" className="text-primary underline underline-offset-4 hover:text-primary/80">
                            Back to login
                        </a>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
