"use client";

import { ProtectedRoute } from "@/contexts/AuthContext";
import { AppLayout } from "@/components/AppLayout";

export default function DashboardLayout({ children }) {
    return (
        <ProtectedRoute>
            <AppLayout>{children}</AppLayout>
        </ProtectedRoute>
    );
}
