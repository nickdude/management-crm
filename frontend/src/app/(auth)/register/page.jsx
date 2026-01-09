"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';

export default function RegisterPage() {
    const router = useRouter();
    const [form, setForm] = useState({ email: '', password: '', firstName: '', lastName: '', tenantName: '' });
    const [loading, setLoading] = useState(false);

    function update(k, v) { setForm((f) => ({ ...f, [k]: v })); }

    async function onSubmit(e) {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await api.post('/auth/register', form);
            toast.success('Account created! Please check your email to verify your account.');
            sessionStorage.setItem('verificationToken', res.data.verificationToken || '');
            sessionStorage.setItem('email', form.email);
            // Redirect to check email page instead of verify-email
            router.push('/check-email');
        } catch (err) {
            toast.error(err.message);
        } finally { setLoading(false); }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-12">
            <Toaster />
            <Card className="w-full max-w-md">
                <CardHeader className="space-y-1">
                    <CardTitle className="text-2xl font-bold">Create an account</CardTitle>
                    <CardDescription>Enter your details to create your account</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={onSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="tenantName">Organization Name</Label>
                            <Input
                                id="tenantName"
                                placeholder="Acme Corp"
                                value={form.tenantName}
                                onChange={(e) => update('tenantName', e.target.value)}
                                required
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="firstName">First Name</Label>
                                <Input
                                    id="firstName"
                                    placeholder="John"
                                    value={form.firstName}
                                    onChange={(e) => update('firstName', e.target.value)}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="lastName">Last Name</Label>
                                <Input
                                    id="lastName"
                                    placeholder="Doe"
                                    value={form.lastName}
                                    onChange={(e) => update('lastName', e.target.value)}
                                    required
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="name@example.com"
                                value={form.email}
                                onChange={(e) => update('email', e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password">Password</Label>
                            <Input
                                id="password"
                                type="password"
                                placeholder="At least 6 characters"
                                value={form.password}
                                onChange={(e) => update('password', e.target.value)}
                                required
                                minLength={6}
                            />
                        </div>
                        <Button type="submit" disabled={loading} className="w-full">
                            {loading ? 'Creating…' : 'Create account'}
                        </Button>
                        <div className="text-sm text-center text-muted-foreground">
                            <span>Already have an account?</span>
                            <a href="/login" className="text-primary underline underline-offset-4 hover:text-primary/80 ml-1">
                                Sign in
                            </a>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
