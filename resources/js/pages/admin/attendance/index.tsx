import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { CheckCircle2, Search, Users, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type { BreadcrumbItem } from '@/types';
import type { Event, PaginatedData } from '@/types/event';
import { Pagination } from '@/components/pagination';

type Props = {
    events: PaginatedData<Event>;
    filters: {
        search?: string;
    };
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin Dashboard', href: '/admin/dashboard' },
    { title: 'Attendance Management', href: '/admin/attendance' },
];

export default function AttendanceIndex({ events, filters }: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/admin/attendance', { search }, { preserveState: true });
    };

    const markAttendance = (
        regId: number,
        status: 'registered' | 'attended' | 'cancelled',
    ) => {
        router.put(
            `/admin/attendance/${regId}`,
            { status },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSelectedEvent((prev) => {
                        if (!prev) return null;
                        return {
                            ...prev,
                            registrations: prev.registrations?.map((r) =>
                                r.id === regId ? { ...r, status } : r,
                            ),
                        };
                    });
                },
            },
        );
    };

    return (
        <>
            <Head title="Attendance Management" />

            <div className="flex-1 space-y-6 p-4 md:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            Attendance Management
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Select an event to mark participant attendance.
                        </p>
                    </div>
                </div>

                <Card>
                    <CardContent className="pt-6">
                        <form
                            onSubmit={handleSearch}
                            className="flex flex-col gap-4 md:flex-row md:items-center"
                        >
                            <div className="relative flex-1">
                                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    placeholder="Search events by title..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="pl-9"
                                />
                            </div>
                            <Button type="submit" variant="secondary">
                                Filter Events
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {events.data.length === 0 ? (
                        <div className="col-span-full py-12 text-center text-muted-foreground">
                            No events found.
                        </div>
                    ) : (
                        events.data.map((event) => {
                            const presentCount =
                                event.registrations?.filter(
                                    (r) => r.status === 'attended',
                                ).length || 0;
                            const absentCount =
                                (event.registrations?.length || 0) -
                                presentCount;

                            return (
                                <Card
                                    key={event.id}
                                    className="flex flex-col shadow-sm"
                                >
                                    <CardHeader className="pb-3">
                                        <CardTitle className="line-clamp-1 text-base">
                                            {event.title}
                                        </CardTitle>
                                        <div className="text-sm text-muted-foreground">
                                            {new Date(
                                                event.event_date,
                                            ).toLocaleDateString()}
                                        </div>
                                    </CardHeader>
                                    <CardContent className="flex-1 space-y-4">
                                        <div className="flex items-center justify-between text-sm">
                                            <span className="font-medium">
                                                Registered:{' '}
                                                {event.registered_count}
                                            </span>
                                            <Badge
                                                variant={
                                                    event.status === 'completed'
                                                        ? 'secondary'
                                                        : 'default'
                                                }
                                                className="font-normal capitalize"
                                            >
                                                {event.status}
                                            </Badge>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2 text-sm">
                                            <div className="rounded-md border bg-emerald-50 p-2 text-center text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400">
                                                <div className="text-lg font-bold">
                                                    {presentCount}
                                                </div>
                                                <div className="text-[10px] tracking-wider uppercase">
                                                    Present
                                                </div>
                                            </div>
                                            <div className="rounded-md border bg-rose-50 p-2 text-center text-rose-700 dark:bg-rose-950/20 dark:text-rose-400">
                                                <div className="text-lg font-bold">
                                                    {absentCount}
                                                </div>
                                                <div className="text-[10px] tracking-wider uppercase">
                                                    Absent
                                                </div>
                                            </div>
                                        </div>
                                        <Button
                                            className="mt-2 w-full"
                                            variant="secondary"
                                            onClick={() =>
                                                setSelectedEvent(event)
                                            }
                                        >
                                            <Users className="mr-2 h-4 w-4" />{' '}
                                            Start Attendance
                                        </Button>
                                    </CardContent>
                                </Card>
                            );
                        })
                    )}
                </div>

                <Pagination pagination={events} itemName="events" />
            </div>

            {/* Attendance Modal */}
            <Dialog
                open={!!selectedEvent}
                onOpenChange={(open) => !open && setSelectedEvent(null)}
            >
                <DialogContent className="flex max-h-[90vh] max-w-2xl flex-col">
                    <DialogHeader>
                        <DialogTitle>Mark Attendance</DialogTitle>
                        <DialogDescription>
                            {selectedEvent?.title}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="mt-4 flex-1 overflow-y-auto pr-2">
                        {selectedEvent?.registrations?.length === 0 ? (
                            <div className="py-8 text-center text-muted-foreground">
                                No participants registered for this event.
                            </div>
                        ) : (
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b">
                                        <th className="py-2 text-left font-medium">
                                            Participant
                                        </th>
                                        <th className="py-2 text-left font-medium">
                                            Status
                                        </th>
                                        <th className="py-2 text-right font-medium">
                                            Action
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {selectedEvent?.registrations?.map(
                                        (reg) => (
                                            <tr
                                                key={reg.id}
                                                className="border-b last:border-0"
                                            >
                                                <td className="py-3">
                                                    <div className="font-medium">
                                                        {reg.user?.name}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">
                                                        {reg.ticket_code}
                                                    </div>
                                                </td>
                                                <td className="py-3">
                                                    {reg.status ===
                                                    'attended' ? (
                                                        <span className="inline-flex items-center font-medium text-emerald-600 dark:text-emerald-400">
                                                            <CheckCircle2 className="mr-1 h-4 w-4" />{' '}
                                                            Present
                                                        </span>
                                                    ) : reg.status ===
                                                      'cancelled' ? (
                                                        <span className="inline-flex items-center font-medium text-rose-600 dark:text-rose-400">
                                                            <XCircle className="mr-1 h-4 w-4" />{' '}
                                                            Absent
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center text-muted-foreground">
                                                            Pending
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-3 text-right">
                                                    <div className="flex justify-end gap-1">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-8 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950"
                                                            onClick={() =>
                                                                markAttendance(
                                                                    reg.id,
                                                                    'attended',
                                                                )
                                                            }
                                                            disabled={
                                                                reg.status ===
                                                                'attended'
                                                            }
                                                        >
                                                            Present
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-8 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950"
                                                            onClick={() =>
                                                                markAttendance(
                                                                    reg.id,
                                                                    'cancelled',
                                                                )
                                                            }
                                                            disabled={
                                                                reg.status ===
                                                                'cancelled'
                                                            }
                                                        >
                                                            Absent
                                                        </Button>
                                                        {reg.status !==
                                                            'registered' && (
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="h-8 text-muted-foreground hover:bg-muted hover:text-foreground"
                                                                onClick={() =>
                                                                    markAttendance(
                                                                        reg.id,
                                                                        'registered',
                                                                    )
                                                                }
                                                            >
                                                                Reset
                                                            </Button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ),
                                    )}
                                </tbody>
                            </table>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}

AttendanceIndex.layout = {
    breadcrumbs,
};
