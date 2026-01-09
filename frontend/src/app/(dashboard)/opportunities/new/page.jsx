'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import api from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft } from 'lucide-react';

const NewOpportunityPage = () => {
    const router = useRouter();
    const { handleError } = useApiErrorHandler();
    const [loading, setLoading] = useState(false);
    const [staff, setStaff] = useState([]);
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        amount: '',
        stage: 'QUALIFICATION',
        probability: '50',
        source: 'OTHER',
        type: 'NEW_BUSINESS',
        priority: 'MEDIUM',
        contactName: '',
        contactEmail: '',
        contactPhone: '',
        company: '',
        expectedCloseDate: '',
        assignedToId: '',
        tagsText: '',
        notes: ''
    });

    useEffect(() => {
        fetchStaff();
    }, []);

    const fetchStaff = async () => {
        try {
            const response = await api.get('/organization/staff-for-assignment');
            setStaff(response.data?.staff || response.staff || []);
        } catch (error) {
            // Silently fail for staff fetch - not critical
        }
    };

    const handleChange = (field, value) => {
        setFormData({ ...formData, [field]: value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const tags = formData.tagsText
                ? formData.tagsText.split(',').map(t => t.trim()).filter(Boolean)
                : [];

            const payload = {
                name: formData.name,
                description: formData.description || undefined,
                amount: parseFloat(formData.amount) || 0,
                stage: formData.stage,
                probability: parseInt(formData.probability) || 0,
                source: formData.source,
                type: formData.type,
                priority: formData.priority,
                contactName: formData.contactName || undefined,
                contactEmail: formData.contactEmail || undefined,
                contactPhone: formData.contactPhone || undefined,
                company: formData.company || undefined,
                expectedCloseDate: formData.expectedCloseDate ? formData.expectedCloseDate : undefined,
                assignedToId: formData.assignedToId || undefined,
                tags,
                notes: formData.notes || undefined
            };

            await api.post('/opportunities', payload);
            router.push('/opportunities');
        } catch (error) {
            handleError(error, {
                permission: 'You do not have permission to create opportunities.',
                default: 'Failed to create opportunity'
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => router.back()}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                    <h1 className="text-3xl font-bold">New Opportunity</h1>
                    <p className="text-muted-foreground">Create a new sales opportunity</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Basic Information */}
                <Card>
                    <CardHeader>
                        <CardTitle>Basic Information</CardTitle>
                        <CardDescription>Enter the core details of the opportunity</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="name" className="text-sm font-medium">Name *</Label>
                            <Input
                                id="name"
                                placeholder="Enterprise Software Deal"
                                value={formData.name}
                                onChange={(e) => handleChange('name', e.target.value)}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="description" className="text-sm font-medium">Description</Label>
                            <Textarea
                                id="description"
                                placeholder="Opportunity details..."
                                value={formData.description}
                                onChange={(e) => handleChange('description', e.target.value)}
                                rows={3}
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="amount" className="text-sm font-medium">Amount ($) *</Label>
                                <Input
                                    id="amount"
                                    type="number"
                                    step="0.01"
                                    placeholder="50000"
                                    value={formData.amount}
                                    onChange={(e) => handleChange('amount', e.target.value)}
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="company" className="text-sm font-medium">Company</Label>
                                <Input
                                    id="company"
                                    placeholder="Acme Corp"
                                    value={formData.company}
                                    onChange={(e) => handleChange('company', e.target.value)}
                                />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Opportunity Details */}
                <Card>
                    <CardHeader>
                        <CardTitle>Opportunity Details</CardTitle>
                        <CardDescription>Set stage, probability, and classification</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="stage" className="text-sm font-medium">Stage</Label>
                                <Select value={formData.stage} onValueChange={(value) => handleChange('stage', value)}>
                                    <SelectTrigger id="stage" className="w-full">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="QUALIFICATION">Qualification</SelectItem>
                                        <SelectItem value="NEEDS_ANALYSIS">Needs Analysis</SelectItem>
                                        <SelectItem value="PROPOSAL">Proposal</SelectItem>
                                        <SelectItem value="NEGOTIATION">Negotiation</SelectItem>
                                        <SelectItem value="CLOSED_WON">Closed Won</SelectItem>
                                        <SelectItem value="CLOSED_LOST">Closed Lost</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="probability" className="text-sm font-medium">Probability (%)</Label>
                                <div className="flex items-center gap-3">
                                    <Input
                                        id="probability"
                                        type="range"
                                        min="0"
                                        max="100"
                                        step="5"
                                        value={formData.probability}
                                        onChange={(e) => handleChange('probability', e.target.value)}
                                        className="cursor-pointer"
                                    />
                                    <Input
                                        aria-label="probability-number"
                                        type="number"
                                        min="0"
                                        max="100"
                                        step="1"
                                        value={formData.probability}
                                        onChange={(e) => handleChange('probability', e.target.value)}
                                        className="w-20"
                                    />
                                </div>
                                <p className="text-xs text-muted-foreground">Use slider or type value (0-100)</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="source" className="text-sm font-medium">Source</Label>
                                <Select value={formData.source} onValueChange={(value) => handleChange('source', value)}>
                                    <SelectTrigger id="source" className="w-full">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="LEAD_CONVERSION">Lead Conversion</SelectItem>
                                        <SelectItem value="WEBSITE">Website</SelectItem>
                                        <SelectItem value="REFERRAL">Referral</SelectItem>
                                        <SelectItem value="PARTNER">Partner</SelectItem>
                                        <SelectItem value="CAMPAIGN">Campaign</SelectItem>
                                        <SelectItem value="COLD_CALL">Cold Call</SelectItem>
                                        <SelectItem value="OTHER">Other</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="type" className="text-sm font-medium">Type</Label>
                                <Select value={formData.type} onValueChange={(value) => handleChange('type', value)}>
                                    <SelectTrigger id="type" className="w-full">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="NEW_BUSINESS">New Business</SelectItem>
                                        <SelectItem value="EXISTING_BUSINESS">Existing Business</SelectItem>
                                        <SelectItem value="RENEWAL">Renewal</SelectItem>
                                        <SelectItem value="UPSELL">Upsell</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="priority" className="text-sm font-medium">Priority</Label>
                                <Select value={formData.priority} onValueChange={(value) => handleChange('priority', value)}>
                                    <SelectTrigger id="priority" className="w-full">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="URGENT">Urgent</SelectItem>
                                        <SelectItem value="HIGH">High</SelectItem>
                                        <SelectItem value="MEDIUM">Medium</SelectItem>
                                        <SelectItem value="LOW">Low</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="expectedCloseDate" className="text-sm font-medium">Expected Close Date</Label>
                            <Input
                                id="expectedCloseDate"
                                type="date"
                                value={formData.expectedCloseDate}
                                onChange={(e) => handleChange('expectedCloseDate', e.target.value)}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="assignedToId" className="text-sm font-medium">Assign To</Label>
                            <Select value={formData.assignedToId || 'unassigned'} onValueChange={(value) => handleChange('assignedToId', value === 'unassigned' ? '' : value)}>
                                <SelectTrigger id="assignedToId" className="w-full">
                                    <SelectValue placeholder="Select staff member" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="unassigned">Unassigned</SelectItem>
                                    {staff.map((s) => (
                                        <SelectItem key={s.id} value={s.id}>
                                            {s.firstName} {s.lastName}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </CardContent>
                </Card>

                {/* Contact Information */}
                <Card>
                    <CardHeader>
                        <CardTitle>Contact Information</CardTitle>
                        <CardDescription>Primary contact for this opportunity</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="contactName" className="text-sm font-medium">Contact Name</Label>
                                <Input
                                    id="contactName"
                                    placeholder="John Doe"
                                    value={formData.contactName}
                                    onChange={(e) => handleChange('contactName', e.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="contactEmail" className="text-sm font-medium">Contact Email</Label>
                                <Input
                                    id="contactEmail"
                                    type="email"
                                    placeholder="john@example.com"
                                    value={formData.contactEmail}
                                    onChange={(e) => handleChange('contactEmail', e.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="contactPhone" className="text-sm font-medium">Contact Phone</Label>
                                <Input
                                    id="contactPhone"
                                    type="tel"
                                    placeholder="+1234567890"
                                    value={formData.contactPhone}
                                    onChange={(e) => handleChange('contactPhone', e.target.value)}
                                />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Additional Information */}
                <Card>
                    <CardHeader>
                        <CardTitle>Additional Information</CardTitle>
                        <CardDescription>Tags and notes</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="tags" className="text-sm font-medium">Tags</Label>
                            <Input
                                id="tags"
                                placeholder="enterprise, high-value, q4"
                                value={formData.tagsText}
                                onChange={(e) => handleChange('tagsText', e.target.value)}
                            />
                            <p className="text-xs text-muted-foreground">Comma-separated tags</p>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="notes" className="text-sm font-medium">Notes</Label>
                            <Textarea
                                id="notes"
                                placeholder="Additional notes about this opportunity..."
                                value={formData.notes}
                                onChange={(e) => handleChange('notes', e.target.value)}
                                rows={4}
                            />
                        </div>
                    </CardContent>
                </Card>

                {/* Actions */}
                <div className="flex justify-end gap-4">
                    <Button type="button" variant="outline" onClick={() => router.back()}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={loading}>
                        {loading ? 'Creating...' : 'Create Opportunity'}
                    </Button>
                </div>
            </form>
        </div>
    );
};

export default NewOpportunityPage;
