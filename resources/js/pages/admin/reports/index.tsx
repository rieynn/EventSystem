import { Head } from '@inertiajs/react';
import { CalendarDays, FileText, FileSpreadsheet, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import type { BreadcrumbItem } from '@/types';

type Props = {
    metrics: {
        totalUsers: number;
        totalEvents: number;
        totalRegistrations: number;
    };
    eventsByCategory: { category: string; count: number }[];
    eventsByStatus: { status: string; count: number }[];
    topEvents: any[];
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin Dashboard', href: '/admin/dashboard' },
    { title: 'Analytics & Reports', href: '/admin/reports' },
];

export default function ReportsManagement({
    metrics,
    eventsByStatus,
    topEvents,
}: Props) {
    const handleExport = (type: 'events' | 'users' | 'attendance') => {
        window.location.href = `/admin/reports?export=${type}`;
    };

    return (
        <>
            <Head title="Analytics & Reports" />

            <div className="flex-1 space-y-6 p-4 md:p-6">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">
                        Analytics & Reports
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        View platform metrics and generate exportable reports
                        for Events, Users, and Attendance.
                    </p>
                </div>

                {/* KPI Metrics */}
                <div className="grid gap-4 sm:grid-cols-3">
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between space-y-0 pb-2">
                                <p className="text-sm font-medium">
                                    Total Events
                                </p>
                                <CalendarDays className="h-4 w-4 text-muted-foreground" />
                            </div>
                            <div className="text-2xl font-bold">
                                {metrics.totalEvents}
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between space-y-0 pb-2">
                                <p className="text-sm font-medium">
                                    Total Users
                                </p>
                                <Users className="h-4 w-4 text-muted-foreground" />
                            </div>
                            <div className="text-2xl font-bold">
                                {metrics.totalUsers}
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between space-y-0 pb-2">
                                <p className="text-sm font-medium">
                                    Event Registrations
                                </p>
                                <FileText className="h-4 w-4 text-muted-foreground" />
                            </div>
                            <div className="text-2xl font-bold">
                                {metrics.totalRegistrations}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Top Events by Registration</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {topEvents.map((event) => (
                                    <div
                                        key={event.id}
                                        className="flex items-center justify-between"
                                    >
                                        <div className="space-y-1">
                                            <p className="text-sm leading-none font-medium">
                                                {event.title}
                                            </p>
                                            <p className="text-sm text-muted-foreground">
                                                {event.category}
                                            </p>
                                        </div>
                                        <div className="text-sm font-medium">
                                            {event.registrations_count}{' '}
                                            registered
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Events by Status</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {eventsByStatus.map((statusData) => (
                                    <div
                                        key={statusData.status}
                                        className="flex items-center justify-between"
                                    >
                                        <div className="space-y-1">
                                            <p className="text-sm leading-none font-medium capitalize">
                                                {statusData.status}
                                            </p>
                                        </div>
                                        <div className="text-sm font-medium">
                                            {statusData.count} event(s)
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <h2 className="mt-8 mb-4 text-xl font-bold tracking-tight">
                    Generate Reports
                </h2>
                <div className="grid gap-4 md:grid-cols-3">
                    {/* Event Report */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">
                                Event Report
                            </CardTitle>
                            <CardDescription>
                                A comprehensive list of all events, categories,
                                and capacities.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="flex gap-2">
                            <Button
                                variant="secondary"
                                className="w-full"
                                onClick={() => handleExport('events')}
                            >
                                <FileSpreadsheet className="mr-2 h-4 w-4" />{' '}
                                Export CSV
                            </Button>
                        </CardContent>
                    </Card>

                    {/* User Report */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">
                                User Report
                            </CardTitle>
                            <CardDescription>
                                Detailed list of registered users and their
                                platform roles.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="flex gap-2">
                            <Button
                                variant="secondary"
                                className="w-full"
                                onClick={() => handleExport('users')}
                            >
                                <FileSpreadsheet className="mr-2 h-4 w-4" />{' '}
                                Export CSV
                            </Button>
                        </CardContent>
                    </Card>

                    {/* Attendance Report */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">
                                Attendance Report
                            </CardTitle>
                            <CardDescription>
                                Complete record of participant event
                                registrations and attendance status.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="flex gap-2">
                            <Button
                                variant="secondary"
                                className="w-full"
                                onClick={() => handleExport('attendance')}
                            >
                                <FileSpreadsheet className="mr-2 h-4 w-4" />{' '}
                                Export CSV
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}

ReportsManagement.layout = {
    breadcrumbs,
};
