import { Head, Link, setLayoutProps } from '@inertiajs/react';
import {
    Calendar,
    CheckCircle2,
    Clock,
    Plus,
    Ticket,
    Users,
    AlertCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ThemeToggle } from '@/components/theme-toggle';
import {
    ParticipantAnalytics,
    type ParticipantAnalyticsData,
} from '@/components/participant-analytics';
import { usePage } from '@inertiajs/react';
import type { BreadcrumbItem, SharedData } from '@/types';
import type { Event, EventRegistration } from '@/types/event';

type Metrics = {
    totalUsers: number;
    totalAdminUsers: number;
    totalSuperAdminUsers?: number;
    totalParticipantUsers: number;
    totalEvents: number;
    publishedEvents: number;
    completedEvents: number;
    totalRegistrations: number;
    totalAttended?: number;
    pendingActions: number;
    isSuperAdmin?: boolean;
};

type Props = {
    metrics: Metrics;
    recentEvents: Event[];
    recentRegistrations: EventRegistration[];
    analytics: ParticipantAnalyticsData;
};

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: '/admin/dashboard',
    },
];

export default function AdminDashboard({
    metrics,
    recentEvents,
    recentRegistrations,
    analytics,
}: Props) {
    const { auth, flash, status } = usePage<SharedData>().props;
    const isSuperAdmin =
        auth.user.role === 'super-admin' || auth.roles.includes('super-admin');
    const can = (permission: string) =>
        isSuperAdmin || (auth.permissions ?? []).includes(permission);

    const userName = auth.user?.name?.trim() || 'User';
    const dashboardTitle = `${userName} Dashboard`;

    setLayoutProps({
        breadcrumbs: [
            {
                title: dashboardTitle,
                href: '/admin/dashboard',
            },
        ],
    });
    const isVerified =
        typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).get('verified') === '1';
    const successMessage =
        flash?.success ||
        flash?.status ||
        status ||
        (isVerified
            ? 'Email verified successfully. Welcome to EventSphere!'
            : null);

    return (
        <>
            <Head title={dashboardTitle} />

            <div className="flex-1 space-y-6 p-4 md:p-6">
                {successMessage && (
                    <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/15 p-4 text-emerald-700 shadow-sm dark:text-emerald-300">
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-sm font-medium">
                            {successMessage}
                        </span>
                    </div>
                )}
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            {dashboardTitle}
                        </h1>
                    </div>

                    <div className="flex items-center gap-2">
                        <ThemeToggle />
                        {(can('view users') || can('manage users')) && (
                            <Button asChild variant="outline" size="sm">
                                <Link href="/admin/users">
                                    <Users className="mr-2 h-4 w-4" /> Manage
                                    Users
                                </Link>
                            </Button>
                        )}
                        {(can('create events') || can('manage events')) && (
                            <Button asChild size="sm">
                                <Link href="/admin/events">
                                    <Plus className="mr-2 h-4 w-4" /> Create Event
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>

                {/* Metrics Grid */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {(can('view users') || can('manage users')) && (
                        <Card className="border-l-4 border-l-blue-500 shadow-sm">
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Total Users
                                </CardTitle>
                                <Users className="h-4 w-4 text-blue-500" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">
                                    {metrics.totalUsers}
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    {metrics.totalSuperAdminUsers !== undefined
                                        ? `${metrics.totalSuperAdminUsers} Super Admins • `
                                        : ''}
                                    {metrics.totalAdminUsers} Admins &bull;{' '}
                                    {metrics.totalParticipantUsers} Participants
                                </p>
                            </CardContent>
                        </Card>
                    )}

                    {(can('view events') || can('manage events')) && (
                        <Card className="border-l-4 border-l-emerald-500 shadow-sm">
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Active Events
                                </CardTitle>
                                <Calendar className="h-4 w-4 text-emerald-500" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">
                                    {metrics.publishedEvents}
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    {metrics.totalEvents} Total Created &bull;{' '}
                                    {metrics.completedEvents} Completed
                                </p>
                            </CardContent>
                        </Card>
                    )}

                    {(can('view registrations') || can('manage registrations')) && (
                        <Card className="border-l-4 border-l-purple-500 shadow-sm">
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Event Registrations
                                </CardTitle>
                                <Ticket className="h-4 w-4 text-purple-500" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">
                                    {metrics.totalRegistrations}
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Active participant registrations
                                </p>
                            </CardContent>
                        </Card>
                    )}

                    {(can('view events') || can('manage events') || can('view registrations') || can('manage registrations')) && (
                        <Card className="border-l-4 border-l-rose-500 shadow-sm">
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Pending Actions
                                </CardTitle>
                                <AlertCircle className="h-4 w-4 text-rose-500" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">
                                    {metrics.pendingActions}
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Needs review
                                </p>
                            </CardContent>
                        </Card>
                    )}
                </div>

                {(can('view reports') ||
                    can('manage reports') ||
                    can('view attendance') ||
                    can('manage attendance')) && (
                    <ParticipantAnalytics analytics={analytics} />
                )}

                {/* Recent Activity Tables */}
                {(can('view events') ||
                    can('manage events') ||
                    can('view registrations') ||
                    can('manage registrations')) && (
                    <div className="grid gap-6 lg:grid-cols-2">
                        {/* Recent Events */}
                        {(can('view events') || can('manage events')) && (
                            <Card className="shadow-sm">
                                <CardHeader className="flex flex-row items-center justify-between">
                                    <CardTitle className="text-base font-semibold">
                                        Recent Events
                                    </CardTitle>
                                    <Button asChild variant="ghost" size="sm">
                                        <Link href="/admin/events">View All</Link>
                                    </Button>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {recentEvents.length === 0 ? (
                                        <p className="text-sm text-muted-foreground">
                                            No events created yet.
                                        </p>
                                    ) : (
                                        recentEvents.map((event) => (
                                            <div
                                                key={event.id}
                                                className="flex items-center justify-between rounded-lg border p-3"
                                            >
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-sm font-medium">
                                                            {event.title}
                                                        </span>
                                                        <Badge
                                                            variant={
                                                                event.status ===
                                                                'published'
                                                                    ? 'default'
                                                                    : event.status ===
                                                                        'completed'
                                                                      ? 'secondary'
                                                                      : 'outline'
                                                            }
                                                            className="text-xs capitalize"
                                                        >
                                                            {event.status}
                                                        </Badge>
                                                    </div>
                                                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                                        <span>{event.category}</span>
                                                        <span>&bull;</span>
                                                        <span>
                                                            {new Date(
                                                                event.event_date,
                                                            ).toLocaleDateString()}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <span className="text-xs font-semibold">
                                                        {event.registered_count} /{' '}
                                                        {event.capacity}
                                                    </span>
                                                    <p className="text-[10px] text-muted-foreground">
                                                        Registered
                                                    </p>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        {/* Recent Registrations */}
                        {(can('view registrations') ||
                            can('manage registrations')) && (
                            <Card className="shadow-sm">
                                <CardHeader className="flex flex-row items-center justify-between">
                                    <CardTitle className="text-base font-semibold">
                                        Recent Registrations
                                    </CardTitle>
                                    <Button asChild variant="ghost" size="sm">
                                        <Link href="/admin/registrations">
                                            View Roster
                                        </Link>
                                    </Button>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {recentRegistrations.length === 0 ? (
                                        <p className="text-sm text-muted-foreground">
                                            No registrations recorded yet.
                                        </p>
                                    ) : (
                                        recentRegistrations.map((reg) => (
                                            <div
                                                key={reg.id}
                                                className="flex items-center justify-between rounded-lg border p-3"
                                            >
                                                <div className="space-y-1">
                                                    <p className="text-sm font-medium">
                                                        {reg.user?.name ?? 'User'}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        Event:{' '}
                                                        {reg.event?.title ?? 'Event'}
                                                    </p>
                                                </div>
                                                <div className="space-y-1 text-right">
                                                    <Badge
                                                        variant="outline"
                                                        className="border-emerald-200 bg-emerald-50 text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                                                    >
                                                        {reg.ticket_code}
                                                    </Badge>
                                                    <p className="flex items-center justify-end gap-1 text-[10px] text-muted-foreground">
                                                        <Clock className="h-3 w-3" />
                                                        {new Date(
                                                            reg.registered_at,
                                                        ).toLocaleDateString()}
                                                    </p>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </CardContent>
                            </Card>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}

AdminDashboard.layout = {
    breadcrumbs,
};
