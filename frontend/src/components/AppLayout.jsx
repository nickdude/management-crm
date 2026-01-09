"use client";

import { Home, Users, Package, FileText, ShoppingCart, Receipt, Settings, BarChart3, Menu, Target, Users2, ClipboardList, Wallet, Bell, Check, Crown, Shield } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useSocket } from "@/contexts/SocketContext";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import { toast } from "sonner";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";

const navigation = [
    { name: "Dashboard", href: "/dashboard", icon: Home },
    { name: "Leads", href: "/leads", icon: Users },
    { name: "Opportunities", href: "/opportunities", icon: Target },
    { name: "Tasks", href: "/tasks", icon: ClipboardList },
    { name: "Customers", href: "/customers", icon: Users },
    { name: "Products", href: "/products", icon: Package },
    { name: "Quotations", href: "/quotations", icon: FileText },
    { name: "Orders", href: "/orders", icon: ShoppingCart },
    { name: "Invoices", href: "/invoices", icon: Receipt },
    { name: "Accounts", href: "/accounts", icon: Wallet },
    { name: "Reports", href: "/reports", icon: BarChart3 },
    { name: "Staff", href: "/staff", icon: Users2 },
];

const settingsNav = [
    { name: "Settings", href: "/settings", icon: Settings },
    { name: "Custom Roles", href: "/settings/roles", icon: Shield, adminOnly: true },
];

export function AppLayout({ children }) {
    const { user, logout } = useAuth();
    const { notifications, isConnected, setNotifications } = useSocket();
    const pathname = usePathname();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [unreadNotifications, setUnreadNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);

    // Fetch initial unread notifications
    useEffect(() => {
        if (user?.id) {
            fetchUnreadNotifications();
        }
    }, [user?.id]);

    const fetchUnreadNotifications = async () => {
        try {
            const response = await api.get('/notifications?unreadOnly=true&limit=5');
            const unread = response.data?.notifications || [];
            console.log(`[FRONTEND] Fetched ${unread.length} unread notifications:`, unread.map(n => ({ id: n.id, title: n.title })));

            // Validate that all notifications have IDs
            const validNotifications = unread.filter(n => {
                if (!n.id) {
                    console.warn('[FRONTEND] Notification missing ID:', n);
                    return false;
                }
                return true;
            });

            setUnreadNotifications(validNotifications);
            setUnreadCount(response.data?.unreadCount || 0);
        } catch (error) {
            console.error('Error fetching unread notifications:', error);
        }
    };

    // Handle new notifications from socket
    useEffect(() => {
        if (notifications.length > 0) {
            const latestNotif = notifications[0];
            // Add to unread if it's actually new and unread
            if (!latestNotif.isRead) {
                setUnreadNotifications(prev => {
                    // Check if notification already exists
                    if (prev.some(n => n.id === latestNotif.id)) {
                        return prev;
                    }
                    return [latestNotif, ...prev.slice(0, 4)]; // Keep only 5 most recent
                });
                setUnreadCount(prev => prev + 1);
            }
        }
    }, [notifications]);

    // Listen for notification read events from socket
    useEffect(() => {
        const handleNotificationRead = (event) => {
            const { notificationId } = event.detail;
            setUnreadNotifications(prev => prev.filter(n => n.id !== notificationId));
            setUnreadCount(prev => Math.max(0, prev - 1));
        };

        const handleAllNotificationsRead = (event) => {
            setUnreadNotifications([]);
            setUnreadCount(0);
        };

        window.addEventListener('notificationRead', handleNotificationRead);
        window.addEventListener('allNotificationsRead', handleAllNotificationsRead);

        return () => {
            window.removeEventListener('notificationRead', handleNotificationRead);
            window.removeEventListener('allNotificationsRead', handleAllNotificationsRead);
        };
    }, []);

    const handleMarkAsRead = async (notificationId, e) => {
        e.preventDefault();
        e.stopPropagation();

        if (!notificationId) {
            console.warn('[FRONTEND] Notification ID is missing:', notificationId);
            toast.error('Invalid notification');
            return;
        }

        console.log(`[FRONTEND] Marking notification as read:`, notificationId);
        try {
            await api.put(`/notifications/${notificationId}/read`);
            setUnreadNotifications(prev => prev.filter(n => n.id !== notificationId));
            setUnreadCount(prev => Math.max(0, prev - 1));
            toast.success('Marked as read');
        } catch (error) {
            console.error('Error marking as read:', error);
            console.error('Failed for notification ID:', notificationId);
            toast.error('Failed to mark as read');
        }
    };

    const getCategoryColor = (category) => {
        const colors = {
            TASK: 'bg-blue-100 text-blue-800',
            LEAD: 'bg-purple-100 text-purple-800',
            OPPORTUNITY: 'bg-green-100 text-green-800',
            INVENTORY: 'bg-orange-100 text-orange-800',
            QUOTATION: 'bg-yellow-100 text-yellow-800',
            INVOICE: 'bg-red-100 text-red-800',
            PAYMENT: 'bg-teal-100 text-teal-800',
            SYSTEM: 'bg-gray-100 text-gray-800'
        };
        return colors[category] || 'bg-gray-100 text-gray-800';
    };

    const getCategoryIcon = (category) => {
        const icons = {
            TASK: '✓',
            LEAD: '👤',
            OPPORTUNITY: '🎯',
            INVENTORY: '📦',
            QUOTATION: '📋',
            INVOICE: '💰',
            PAYMENT: '💳',
            SYSTEM: '⚙️'
        };
        return icons[category] || '📢';
    };

    const initials = user ? `${user.firstName[0]}${user.lastName[0]}`.toUpperCase() : "U";

    return (
        <div className="flex h-screen bg-gray-50">
            {/* Sidebar */}
            <aside className="hidden md:flex md:flex-col md:w-64 bg-white border-r">
                <div className="flex items-center h-16 px-6 border-b gap-3">
                    <div className="h-10 w-10 rounded bg-primary/10 flex items-center justify-center flex-shrink-0">
                        {user?.tenant?.logo ? (
                            <img
                                src={user.tenant.logo.startsWith('http') ? user.tenant.logo : `${(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001').replace('/api/v1', '')}${user.tenant.logo}`}
                                alt={user.tenant.name || 'Logo'}
                                className="h-full w-full object-contain rounded"
                                onError={(e) => {
                                    e.target.style.display = 'none';
                                }}
                            />
                        ) : (
                            <span className="text-primary font-bold text-lg">
                                {user?.tenant?.name?.[0] || 'C'}
                            </span>
                        )}
                    </div>
                    <h1 className="text-xl font-bold text-primary truncate">
                        {user?.tenant?.name || 'CRM'}
                    </h1>
                </div>
                <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
                    {navigation.map((item) => {
                        const isActive = pathname === item.href;
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.name}
                                href={item.href}
                                className={`flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${isActive
                                    ? "bg-primary text-primary-foreground"
                                    : "text-gray-700 hover:bg-gray-100"
                                    }`}
                            >
                                <Icon className="w-5 h-5 mr-3" />
                                {item.name}
                            </Link>
                        );
                    })}

                    {/* Settings Section */}
                    <div className="pt-4">
                        <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                            Configuration
                        </div>
                        {settingsNav.map((item) => {
                            if (item.adminOnly && user?.role !== 'ADMIN' && user?.role !== 'SUPER_ADMIN') {
                                return null;
                            }

                            // Avoid lighting up both Settings and Custom Roles at once
                            const isActive = item.href === '/settings'
                                ? pathname === '/settings'
                                : pathname === item.href || pathname.startsWith(item.href + '/');

                            const Icon = item.icon;
                            return (
                                <Link
                                    key={item.name}
                                    href={item.href}
                                    className={`flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${isActive
                                        ? "bg-primary text-primary-foreground"
                                        : "text-gray-700 hover:bg-gray-100"
                                        }`}
                                >
                                    <Icon className="w-5 h-5 mr-3" />
                                    {item.name}
                                </Link>
                            );
                        })}
                    </div>

                    {user?.role === 'SUPER_ADMIN' && (
                        <>
                            <Separator className="my-3" />
                            <div className="px-3 py-1 text-xs uppercase tracking-wide text-gray-500 flex items-center gap-1">
                                <Crown className="w-3.5 h-3.5" /> Superadmin
                            </div>
                            {[{ name: 'Plans', href: '/superadmin/plans', icon: Settings }, { name: 'Tenants', href: '/superadmin/tenants', icon: Users2 }].map((item) => {
                                const isActive = pathname === item.href;
                                const Icon = item.icon;
                                return (
                                    <Link
                                        key={item.name}
                                        href={item.href}
                                        className={`flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${isActive
                                            ? 'bg-primary text-primary-foreground'
                                            : 'text-gray-700 hover:bg-gray-100'
                                            }`}
                                    >
                                        <Icon className="w-5 h-5 mr-3" />
                                        {item.name}
                                    </Link>
                                );
                            })}
                        </>
                    )}
                </nav>
                <div className="p-4 border-t">
                    <div className="flex items-center space-x-3">
                        <Avatar>
                            <AvatarFallback>{initials}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{user?.firstName} {user?.lastName}</p>
                            <p className="text-xs text-muted-foreground truncate">{user?.tenant?.name}</p>
                        </div>
                    </div>
                </div>
            </aside>

            {/* Main content */}
            <div className="flex flex-col flex-1 overflow-hidden">
                {/* Top bar */}
                <header className="flex items-center justify-between h-16 px-6 bg-white border-b">
                    <div className="flex items-center space-x-4">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="md:hidden"
                            onClick={() => setSidebarOpen(!sidebarOpen)}
                        >
                            <Menu className="w-6 h-6" />
                        </Button>
                        <h2 className="text-lg font-semibold">
                            {navigation.find(item => item.href === pathname)?.name || "Dashboard"}
                        </h2>
                    </div>
                    <div className="flex items-center space-x-4">
                        {/* Socket Connection Status */}
                        <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} title={isConnected ? 'Connected' : 'Disconnected'} />

                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="relative">
                                    <Bell className="w-5 h-5" />
                                    {unreadCount > 0 && (
                                        <span className="absolute top-1 right-1 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white transform translate-x-1/2 -translate-y-1/2 bg-red-600 rounded-full">
                                            {Math.min(unreadCount, 99)}
                                        </span>
                                    )}
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-96">
                                <DropdownMenuLabel className="flex justify-between items-center">
                                    <span>Unread Notifications</span>
                                    <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">{unreadCount}</span>
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <div className="max-h-96 overflow-y-auto">
                                    {unreadNotifications.length > 0 ? (
                                        unreadNotifications.map((notif) => (
                                            <DropdownMenuItem key={notif.id} className="flex flex-col items-start py-3 cursor-pointer hover:bg-gray-50" asChild>
                                                <Link href={notif.actionUrl || '/notifications'}>
                                                    <div className="flex items-start gap-2 w-full">
                                                        <span className="text-lg mt-1">{getCategoryIcon(notif.category)}</span>
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-sm font-medium truncate">{notif.title}</p>
                                                            <p className="text-xs text-muted-foreground truncate">{notif.message}</p>
                                                            <div className="flex items-center gap-2 mt-1">
                                                                <span className={`inline-block text-xs px-2 py-1 rounded ${getCategoryColor(notif.category)}`}>
                                                                    {notif.category}
                                                                </span>
                                                                <button
                                                                    onClick={(e) => handleMarkAsRead(notif.id, e)}
                                                                    className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1"
                                                                    title="Mark as read"
                                                                >
                                                                    <Check className="h-3 w-3" />
                                                                    Mark read
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </Link>
                                            </DropdownMenuItem>
                                        ))
                                    ) : (
                                        <div className="p-4 text-center text-sm text-muted-foreground">
                                            No unread notifications
                                        </div>
                                    )}
                                </div>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem asChild>
                                    <Link href="/notifications" className="w-full text-center text-sm text-primary font-medium">
                                        View All Notifications
                                    </Link>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="relative">
                                    <Avatar className="w-8 h-8">
                                        <AvatarFallback>{initials}</AvatarFallback>
                                    </Avatar>
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-56">
                                <DropdownMenuLabel>
                                    <div className="flex flex-col space-y-1">
                                        <p className="text-sm font-medium">{user?.firstName} {user?.lastName}</p>
                                        <p className="text-xs text-muted-foreground">{user?.email}</p>
                                    </div>
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem asChild>
                                    <Link href="/settings">Settings</Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                    <Link href="/settings/profile">Profile</Link>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={logout} className="text-red-600">
                                    Logout
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </header>

                {/* Page content */}
                <main className="flex-1 overflow-y-auto p-6">
                    {children}
                </main>
            </div>
        </div>
    );
}
