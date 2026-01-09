"use client";
import { useState } from 'react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);

    async function onSubmit(e) {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await api.post('/auth/forgot-password', { email });
            toast.success(res.message || 'Check your email for reset link');
            sessionStorage.setItem('resetToken', res.resetToken || '');
            setSent(true);
        } catch (err) {
            toast.error(err.message);
        } finally { setLoading(false); }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-12">
            <Toaster />
            <Card className="w-full max-w-md">
                <CardHeader className="space-y-1">
                    <CardTitle className="text-2xl font-bold">Forgot Password</CardTitle>
                    <CardDescription>
                        {sent
                            ? 'Check your email for the reset link'
                            : 'Enter your email to receive a password reset link'
                        }
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {!sent ? (
                        <form onSubmit={onSubmit} className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="email">Email</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="name@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                            <Button type="submit" disabled={loading} className="w-full">
                                {loading ? 'Sending…' : 'Send reset link'}
                            </Button>
                            <div className="text-sm text-center text-muted-foreground">
                                <a href="/login" className="text-primary underline underline-offset-4 hover:text-primary/80">
                                    Back to login
                                </a>
                            </div>
                        </form>
                    ) : (
                        <div className="space-y-4">
                            <p className="text-sm text-center text-muted-foreground">
                                If an account exists with <strong>{email}</strong>, you will receive a password reset link shortly.
                            </p>
                            <Button onClick={() => setSent(false)} variant="outline" className="w-full">
                                Try another email
                            </Button>
                            <div className="text-sm text-center text-muted-foreground">
                                <a href="/login" className="text-primary underline underline-offset-4 hover:text-primary/80">
                                    Back to login
                                </a>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
