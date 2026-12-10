import { Head, Link, setLayoutProps } from '@inertiajs/react';
import {
    Calendar,
    CalendarDays,
    CheckCircle2,
    Clock,
    MapPin,
    Sparkles,
    Ticket,
    UserCheck,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ThemeToggle } from '@/components/theme-toggle';
import type { BreadcrumbItem, SharedData } from '@/types';
import type { Event, EventRegistration } from '@/types/event';
import { usePage } from '@inertiajs/react';

type Props = {
    myRegistrationsCount: number;
    myUpcomingRegistrations: EventRegistration[];
    featuredEvents: Event[];
};

export default function ParticipantDashboard({
    myRegistrationsCount,
    myUpcomingRegistrations,
    featuredEvents,
}: Props) {
    const { auth, flash, status } = usePage<SharedData>().props;
    const isSuperAdmin =
        auth.roles.includes('super-admin') || auth.user?.role === 'super-admin';
    const can = (permission: string) =>
        isSuperAdmin || (auth.permissions ?? []).includes(permission);

    const userName = auth.user?.name?.trim() || 'User';
    const dashboardTitle = `${userName} Dashboard`;
    const breadcrumbs: BreadcrumbItem[] = [
        { title: dashboardTitle, href: '/participant/dashboard' },
    ];
    setLayoutProps({ breadcrumbs });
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
                {/* Hero Banner */}
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 p-6 text-white shadow-lg sm:p-8">
                    <div className="relative z-10 flex items-start justify-between gap-3">
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-medium backdrop-blur-md">
                            <Sparkles className="h-3.5 w-3.5" /> Event
                            Participant Portal
                        </div>
                        <ThemeToggle className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white focus-visible:ring-white" />
                    </div>
                    <div className="relative z-10 max-w-xl space-y-2">
                        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                            {dashboardTitle}
                        </h1>
                        <p className="text-sm text-blue-100">
                            Welcome back, {auth.user.name}! Discover exciting upcoming tech conferences, design
                            workshops, and community events.
                        </p>
                        <div className="flex flex-wrap items-center gap-3 pt-2">
                            {can('view published events') && (
                                <Button
                                    asChild
                                    variant="secondary"
                                    size="sm"
                                    className="font-semibold"
                                >
                                    <Link href="/participant/events">
                                        <CalendarDays className="mr-2 h-4 w-4" />{' '}
                                        Browse Events
                                    </Link>
                                </Button>
                            )}
                            {(can('view own tickets') ||
                                can('view own registrations')) && (
                                <Button
                                    asChild
                                    variant="outline"
                                    size="sm"
                                    className="border-white/30 bg-white/10 font-semibold text-white hover:bg-white/20"
                                >
                                    <Link href="/participant/my-events">
                                        <Ticket className="mr-2 h-4 w-4" /> View My
                                        Tickets ({myRegistrationsCount})
                                    </Link>
                                </Button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Dashboard Stats */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {can('view own registrations') && (
                        <Card className="border-l-4 border-l-blue-500 shadow-sm">
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    My Registered Events
                                </CardTitle>
                                <Ticket className="h-4 w-4 text-blue-500" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">
                                    {myRegistrationsCount}
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Confirmed ticket passes
                                </p>
                            </CardContent>
                        </Card>
                    )}

                    {can('view own registrations') && (
                        <Card className="border-l-4 border-l-emerald-500 shadow-sm">
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Upcoming Sessions
                                </CardTitle>
                                <Calendar className="h-4 w-4 text-emerald-500" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">
                                    {myUpcomingRegistrations.length}
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Scheduled events on calendar
                                </p>
                            </CardContent>
                        </Card>
                    )}

                    <Card className="border-l-4 border-l-purple-500 shadow-sm">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Account Role
                            </CardTitle>
                            <UserCheck className="h-4 w-4 text-purple-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-xl font-bold capitalize">
                                {auth.user.role ?? 'Participant'}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Active status &bull; {auth.user.email}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Main Content Layout */}
                {(can('view published events') ||
                    can('view own registrations')) && (
                    <div className="grid gap-6 lg:grid-cols-3">
                        {/* Featured Events */}
                        {can('view published events') && (
                            <div className={`space-y-4 ${can('view own registrations') ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
                                <div className="flex items-center justify-between">
                                    <h2 className="text-lg font-bold tracking-tight">
                                        Featured Events to Explore
                                    </h2>
                                    <Button asChild variant="ghost" size="sm">
                                        <Link href="/participant/events">
                                            View All &rarr;
                                        </Link>
                                    </Button>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    {featuredEvents.map((evt) => (
                                        <Card
                                            key={evt.id}
                                            className="flex flex-col justify-between overflow-hidden shadow-sm transition-shadow hover:shadow-md"
                                        >
                                            <div>
                                                {evt.image_url ? (
                                                    <img
                                                        src={evt.image_url}
                                                        alt={evt.title}
                                                        className="h-32 w-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-32 w-full items-center justify-center bg-slate-800 text-white">
                                                        <Calendar className="h-8 w-8 opacity-40" />
                                                    </div>
                                                )}
                                                <CardHeader className="p-4 pb-2">
                                                    <Badge
                                                        variant="outline"
                                                        className="w-fit text-[10px]"
                                                    >
                                                        {evt.category}
                                                    </Badge>
                                                    <CardTitle className="mt-1 line-clamp-1 text-base font-bold">
                                                        {evt.title}
                                                    </CardTitle>
                                                </CardHeader>
                                                <CardContent className="space-y-1 p-4 pt-0 text-xs text-muted-foreground">
                                                    <p className="mb-2 line-clamp-2">
                                                        {evt.description}
                                                    </p>
                                                    <div className="flex items-center gap-1.5">
                                                        <Clock className="h-3 w-3 text-primary" />
                                                        <span>
                                                            {new Date(
                                                                evt.event_date,
                                                            ).toLocaleDateString()}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-1.5">
                                                        <MapPin className="h-3 w-3 text-primary" />
                                                        <span className="truncate">
                                                            {evt.location}
                                                        </span>
                                                    </div>
                                                </CardContent>
                                            </div>

                                            <div className="p-4 pt-0">
                                                {evt.is_registered ? (
                                                    <Button
                                                        disabled
                                                        variant="secondary"
                                                        size="sm"
                                                        className="w-full text-xs"
                                                    >
                                                        <CheckCircle2 className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />{' '}
                                                        Registered
                                                    </Button>
                                                ) : (
                                                    <Button
                                                        asChild
                                                        size="sm"
                                                        className="w-full text-xs"
                                                    >
                                                        <Link
                                                            href={`/participant/events/${evt.id}`}
                                                        >
                                                            View & Register
                                                        </Link>
                                                    </Button>
                                                )}
                                            </div>
                                        </Card>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Upcoming Registered Events Sidebar */}
                        {can('view own registrations') && (
                            <div className={`space-y-4 ${!can('view published events') ? 'lg:col-span-3' : ''}`}>
                                <h2 className="text-lg font-bold tracking-tight">
                                    My Upcoming Schedule
                                </h2>

                                <Card className="shadow-sm">
                                    <CardContent className="space-y-3 p-4">
                                        {myUpcomingRegistrations.length === 0 ? (
                                            <div className="py-6 text-center text-xs text-muted-foreground">
                                                You have not registered for any upcoming
                                                events.
                                                <div className="mt-3">
                                                    <Button
                                                        asChild
                                                        size="sm"
                                                        variant="outline"
                                                    >
                                                        <Link href="/participant/events">
                                                            Browse Events Now
                                                        </Link>
                                                    </Button>
                                                </div>
                                            </div>
                                        ) : (
                                            myUpcomingRegistrations.map((reg) => (
                                                <div
                                                    key={reg.id}
                                                    className="space-y-2 rounded-lg border bg-muted/20 p-3"
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <span className="line-clamp-1 text-xs font-semibold">
                                                            {reg.event?.title}
                                                        </span>
                                                        <Badge
                                                            variant="outline"
                                                            className="border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700"
                                                        >
                                                            Confirmed
                                                        </Badge>
                                                    </div>
                                                    <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                                                        <Clock className="h-3 w-3" />
                                                        {reg.event?.event_date
                                                            ? new Date(
                                                                  reg.event.event_date,
                                                              ).toLocaleString()
                                                            : 'TBA'}
                                                    </p>
                                                    <div className="flex items-center justify-between border-t pt-1 text-[10px] text-muted-foreground">
                                                        <span>
                                                            Ticket: {reg.ticket_code}
                                                        </span>
                                                        <Link
                                                            href="/participant/my-events"
                                                            className="font-medium text-primary hover:underline"
                                                        >
                                                            View Pass &rarr;
                                                        </Link>
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </CardContent>
                                </Card>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}
