import { useEffect, useMemo, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import {
    Calendar,
    CheckCircle2,
    Clock,
    Download,
    Eye,
    Filter,
    Loader2,
    MapPin,
    RotateCcw,
    Search,
    Users,
    XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type { BreadcrumbItem } from '@/types';
import type { Event, EventRegistration, PaginatedData } from '@/types/event';
import { Pagination } from '@/components/pagination';

type Props = {
    events: PaginatedData<Event>;
    allEvents?: { id: number; title: string }[];
    filters: {
        search?: string;
        event_id?: string;
        date?: string;
        date_from?: string;
        date_to?: string;
    };
    summary?: {
        total_events: number;
        total_registered: number;
        total_present: number;
        total_absent: number;
        total_not_marked: number;
        overall_attendance_rate: number;
    };
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin Dashboard', href: '/admin/dashboard' },
    { title: 'Attendance Management', href: '/admin/attendance' },
];

export default function AttendanceIndex({
    events,
    allEvents = [],
    filters,
    summary,
}: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [eventFilter, setEventFilter] = useState(filters.event_id || 'all');
    const [dateFilter, setDateFilter] = useState(filters.date || '');

    // Modals state
    const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
    const [viewingEvent, setViewingEvent] = useState<Event | null>(null);

    // Modal internal participant search and filters
    const [participantSearch, setParticipantSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<
        'all' | 'present' | 'absent' | 'not_marked'
    >('all');
    const [updatingRegId, setUpdatingRegId] = useState<number | null>(null);

    // Keep active modal event synced with updated page props (e.g. after marking attendance or page reload)
    useEffect(() => {
        if (selectedEvent) {
            const fresh = events.data.find((e) => e.id === selectedEvent.id);
            if (fresh) {
                setSelectedEvent(fresh);
            }
        }
    }, [events]);

    useEffect(() => {
        if (viewingEvent) {
            const fresh = events.data.find((e) => e.id === viewingEvent.id);
            if (fresh) {
                setViewingEvent(fresh);
            }
        }
    }, [events]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/attendance',
            {
                search: search || undefined,
                event_id: eventFilter !== 'all' ? eventFilter : undefined,
                date: dateFilter || undefined,
            },
            { preserveState: true },
        );
    };

    const handleResetFilters = () => {
        setSearch('');
        setEventFilter('all');
        setDateFilter('');
        router.get('/admin/attendance', {}, { preserveState: true });
    };

    const markAttendance = (
        regId: number,
        status: 'registered' | 'attended' | 'cancelled',
    ) => {
        if (!selectedEvent) return;
        setUpdatingRegId(regId);

        router.put(
            `/admin/attendance/${regId}`,
            {
                status,
                event_id: selectedEvent.id,
            },
            {
                preserveScroll: true,
                preserveState: true,
                onFinish: () => {
                    setUpdatingRegId(null);
                },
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

    // Filter participants inside modals by search text and status tab
    const filterRoster = (registrations?: EventRegistration[]) => {
        if (!registrations) return [];
        return registrations.filter((reg) => {
            const matchesSearch =
                !participantSearch ||
                reg.user?.name
                    ?.toLowerCase()
                    .includes(participantSearch.toLowerCase()) ||
                reg.user?.email
                    ?.toLowerCase()
                    .includes(participantSearch.toLowerCase()) ||
                reg.ticket_code
                    ?.toLowerCase()
                    .includes(participantSearch.toLowerCase());

            if (!matchesSearch) return false;

            if (statusFilter === 'all') return true;
            if (statusFilter === 'present') return reg.status === 'attended';
            if (statusFilter === 'absent') return reg.status === 'cancelled';
            if (statusFilter === 'not_marked')
                return reg.status === 'registered' || !reg.status;

            return true;
        });
    };

    const activeParticipantsList = useMemo(() => {
        const target = selectedEvent || viewingEvent;
        return filterRoster(target?.registrations);
    }, [selectedEvent, viewingEvent, participantSearch, statusFilter]);

    // Build CSV export download link with current filters
    const exportUrl = useMemo(() => {
        const params = new URLSearchParams();
        if (search) params.set('search', search);
        if (eventFilter && eventFilter !== 'all')
            params.set('event_id', eventFilter);
        if (dateFilter) params.set('date', dateFilter);
        return `/admin/attendance/export?${params.toString()}`;
    }, [search, eventFilter, dateFilter]);

    return (
        <>
            <Head title="Attendance Management" />

            <div className="flex-1 space-y-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            Attendance Management
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Track participant attendance, view rosters, and
                            export attendance records.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <a
                            href={exportUrl}
                            download
                            className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium shadow-xs transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
                        >
                            <Download className="h-4 w-4" />
                            Export CSV
                        </a>
                    </div>
                </div>

                {/* Overall Summary KPI Cards */}
                {summary && (
                    <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-5">
                        <Card className="border-border/80 bg-card/80 shadow-xs backdrop-blur-xs">
                            <CardContent className="p-4">
                                <div className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                                    Total Events
                                </div>
                                <div className="mt-1 text-2xl font-bold">
                                    {summary.total_events}
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-border/80 bg-card/80 shadow-xs backdrop-blur-xs">
                            <CardContent className="p-4">
                                <div className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                                    Total Registered
                                </div>
                                <div className="mt-1 text-2xl font-bold">
                                    {summary.total_registered}
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-border/80 bg-card/80 shadow-xs backdrop-blur-xs">
                            <CardContent className="p-4">
                                <div className="text-xs font-medium tracking-wider text-emerald-600 uppercase dark:text-emerald-400">
                                    Total Present
                                </div>
                                <div className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                                    {summary.total_present}
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-border/80 bg-card/80 shadow-xs backdrop-blur-xs">
                            <CardContent className="p-4">
                                <div className="text-xs font-medium tracking-wider text-amber-600 uppercase dark:text-amber-400">
                                    Not Marked
                                </div>
                                <div className="mt-1 text-2xl font-bold text-amber-600 dark:text-amber-400">
                                    {summary.total_not_marked}
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="col-span-2 border-border/80 bg-card/80 shadow-xs backdrop-blur-xs md:col-span-1">
                            <CardContent className="p-4">
                                <div className="text-xs font-medium tracking-wider text-primary uppercase">
                                    Attendance Rate
                                </div>
                                <div className="mt-1 text-2xl font-bold text-primary">
                                    {summary.overall_attendance_rate}%
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}

                {/* Filter Bar */}
                <Card className="border-border/80 bg-card/90 shadow-xs backdrop-blur-xs">
                    <CardContent className="p-4">
                        <form
                            onSubmit={handleSearch}
                            className="flex flex-col gap-3 md:flex-row md:items-center"
                        >
                            <div className="relative flex-1">
                                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    placeholder="Search events by title or location..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="pl-9"
                                />
                            </div>

                            {allEvents.length > 0 && (
                                <div className="w-full md:w-56">
                                    <Select
                                        value={eventFilter}
                                        onValueChange={(val) =>
                                            setEventFilter(val)
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="All Events" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">
                                                All Events
                                            </SelectItem>
                                            {allEvents.map((evt) => (
                                                <SelectItem
                                                    key={evt.id}
                                                    value={evt.id.toString()}
                                                >
                                                    {evt.title}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}

                            <div className="w-full md:w-44">
                                <Input
                                    type="date"
                                    value={dateFilter}
                                    onChange={(e) =>
                                        setDateFilter(e.target.value)
                                    }
                                    aria-label="Filter by date"
                                />
                            </div>

                            <div className="flex gap-2">
                                <Button
                                    type="submit"
                                    variant="secondary"
                                    className="gap-1.5"
                                >
                                    <Filter className="h-4 w-4" /> Filter
                                </Button>
                                {(search ||
                                    (eventFilter && eventFilter !== 'all') ||
                                    dateFilter) && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        onClick={handleResetFilters}
                                        className="gap-1.5 text-muted-foreground"
                                    >
                                        <RotateCcw className="h-4 w-4" /> Reset
                                    </Button>
                                )}
                            </div>
                        </form>
                    </CardContent>
                </Card>

                {/* Event Cards Grid */}
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {events.data.length === 0 ? (
                        <div className="col-span-full py-16 text-center text-muted-foreground">
                            <Users className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
                            <p className="font-medium">
                                No events found matching your filter criteria.
                            </p>
                            <p className="mt-1 text-sm">
                                Try adjusting your search or clearing active
                                filters.
                            </p>
                        </div>
                    ) : (
                        events.data.map((event) => {
                            const presentCount =
                                event.present_count ??
                                event.registrations?.filter(
                                    (r) => r.status === 'attended',
                                ).length ??
                                0;

                            const absentCount =
                                event.absent_count ??
                                event.registrations?.filter(
                                    (r) => r.status === 'cancelled',
                                ).length ??
                                0;

                            const notMarkedCount =
                                event.not_marked_count ??
                                event.registrations?.filter(
                                    (r) =>
                                        r.status === 'registered' || !r.status,
                                ).length ??
                                0;

                            const totalEligible =
                                event.registered_participants_count ??
                                event.registered_count ??
                                0;

                            const attendanceRate =
                                event.attendance_rate ??
                                (totalEligible > 0
                                    ? Math.round(
                                          (presentCount / totalEligible) * 1000,
                                      ) / 10
                                    : 0);

                            return (
                                <Card
                                    key={event.id}
                                    className="flex flex-col border-border/80 bg-card/90 shadow-xs backdrop-blur-xs transition-all duration-200 hover:border-primary/40"
                                >
                                    <CardHeader className="pb-3">
                                        <CardTitle className="line-clamp-1 text-base">
                                            {event.title}
                                        </CardTitle>
                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                            <span className="inline-flex items-center gap-1">
                                                <Calendar className="h-3 w-3" />
                                                {new Date(
                                                    event.event_date,
                                                ).toLocaleDateString(
                                                    undefined,
                                                    {
                                                        month: 'short',
                                                        day: 'numeric',
                                                        year: 'numeric',
                                                    },
                                                )}
                                            </span>
                                            {event.location && (
                                                <span className="line-clamp-1 inline-flex items-center gap-1">
                                                    <MapPin className="h-3 w-3 shrink-0" />
                                                    {event.location}
                                                </span>
                                            )}
                                        </div>
                                    </CardHeader>

                                    <CardContent className="flex-1 space-y-4">
                                        <div className="flex items-center justify-between text-sm">
                                            <span className="font-medium">
                                                Registered: {totalEligible}
                                            </span>
                                            <div className="flex items-center gap-1.5">
                                                <Badge
                                                    variant="secondary"
                                                    className="text-xs font-normal"
                                                >
                                                    {attendanceRate}% Rate
                                                </Badge>
                                                <Badge
                                                    variant={
                                                        event.status ===
                                                        'completed'
                                                            ? 'secondary'
                                                            : 'default'
                                                    }
                                                    className="font-normal capitalize"
                                                >
                                                    {event.status}
                                                </Badge>
                                            </div>
                                        </div>

                                        {/* Attendance 3-state count boxes */}
                                        <div className="grid grid-cols-3 gap-2 text-sm">
                                            <div className="rounded-md border border-emerald-200 bg-emerald-50 p-2 text-center text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/20 dark:text-emerald-400">
                                                <div className="text-lg font-bold">
                                                    {presentCount}
                                                </div>
                                                <div className="text-[10px] tracking-wider uppercase">
                                                    Present
                                                </div>
                                            </div>

                                            <div className="rounded-md border border-rose-200 bg-rose-50 p-2 text-center text-rose-700 dark:border-rose-800/40 dark:bg-rose-950/20 dark:text-rose-400">
                                                <div className="text-lg font-bold">
                                                    {absentCount}
                                                </div>
                                                <div className="text-[10px] tracking-wider uppercase">
                                                    Absent
                                                </div>
                                            </div>

                                            <div className="rounded-md border border-amber-200 bg-amber-50 p-2 text-center text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/20 dark:text-amber-400">
                                                <div className="text-lg font-bold">
                                                    {notMarkedCount}
                                                </div>
                                                <div className="text-[10px] tracking-wider uppercase">
                                                    Not Marked
                                                </div>
                                            </div>
                                        </div>

                                        {/* Action buttons */}
                                        <div className="grid grid-cols-2 gap-2 pt-2">
                                            <Button
                                                variant="outline"
                                                className="w-full text-xs"
                                                onClick={() => {
                                                    setParticipantSearch('');
                                                    setStatusFilter('all');
                                                    setViewingEvent(event);
                                                }}
                                            >
                                                <Eye className="mr-1.5 h-3.5 w-3.5" />
                                                View Participants
                                            </Button>

                                            <Button
                                                variant="secondary"
                                                className="w-full text-xs"
                                                onClick={() => {
                                                    setParticipantSearch('');
                                                    setStatusFilter('all');
                                                    setSelectedEvent(event);
                                                }}
                                            >
                                                <Users className="mr-1.5 h-3.5 w-3.5" />
                                                Start Attendance
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })
                    )}
                </div>

                <Pagination pagination={events} itemName="events" />
            </div>

            {/* Modal 1: View Participants Roster */}
            <Dialog
                open={!!viewingEvent}
                onOpenChange={(open) => !open && setViewingEvent(null)}
            >
                <DialogContent className="flex max-h-[90vh] max-w-3xl flex-col">
                    <DialogHeader>
                        <div className="flex items-center justify-between pr-6">
                            <div>
                                <DialogTitle className="text-lg font-semibold">
                                    Participant Roster
                                </DialogTitle>
                                <DialogDescription className="mt-1">
                                    {viewingEvent?.title}
                                </DialogDescription>
                            </div>
                            <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => {
                                    const evt = viewingEvent;
                                    setViewingEvent(null);
                                    setSelectedEvent(evt);
                                }}
                                className="gap-1.5"
                            >
                                <Users className="h-4 w-4" /> Start Attendance
                            </Button>
                        </div>
                    </DialogHeader>

                    {/* Stats pills */}
                    <div className="flex flex-wrap gap-2 border-y py-2 text-xs">
                        <span className="rounded-md bg-muted px-2 py-1 font-medium text-muted-foreground">
                            Registered:{' '}
                            {viewingEvent?.registered_participants_count ??
                                viewingEvent?.registered_count ??
                                0}
                        </span>
                        <span className="rounded-md bg-emerald-50 px-2 py-1 font-medium text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400">
                            Present: {viewingEvent?.present_count ?? 0}
                        </span>
                        <span className="rounded-md bg-rose-50 px-2 py-1 font-medium text-rose-700 dark:bg-rose-950/30 dark:text-rose-400">
                            Absent: {viewingEvent?.absent_count ?? 0}
                        </span>
                        <span className="rounded-md bg-amber-50 px-2 py-1 font-medium text-amber-700 dark:bg-amber-950/30 dark:text-amber-400">
                            Not Marked: {viewingEvent?.not_marked_count ?? 0}
                        </span>
                        <span className="rounded-md bg-primary/10 px-2 py-1 font-medium text-primary">
                            Rate: {viewingEvent?.attendance_rate ?? 0}%
                        </span>
                    </div>

                    {/* Filter / Search inside roster */}
                    <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
                        <div className="relative flex-1">
                            <Search className="absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Search by name, email, or ticket code..."
                                value={participantSearch}
                                onChange={(e) =>
                                    setParticipantSearch(e.target.value)
                                }
                                className="h-8 pl-9 text-xs"
                            />
                        </div>
                        <div className="flex gap-1">
                            <Button
                                size="sm"
                                variant={
                                    statusFilter === 'all'
                                        ? 'secondary'
                                        : 'ghost'
                                }
                                className="h-8 px-2.5 text-xs"
                                onClick={() => setStatusFilter('all')}
                            >
                                All
                            </Button>
                            <Button
                                size="sm"
                                variant={
                                    statusFilter === 'present'
                                        ? 'secondary'
                                        : 'ghost'
                                }
                                className="h-8 px-2.5 text-xs text-emerald-600 dark:text-emerald-400"
                                onClick={() => setStatusFilter('present')}
                            >
                                Present
                            </Button>
                            <Button
                                size="sm"
                                variant={
                                    statusFilter === 'absent'
                                        ? 'secondary'
                                        : 'ghost'
                                }
                                className="h-8 px-2.5 text-xs text-rose-600 dark:text-rose-400"
                                onClick={() => setStatusFilter('absent')}
                            >
                                Absent
                            </Button>
                            <Button
                                size="sm"
                                variant={
                                    statusFilter === 'not_marked'
                                        ? 'secondary'
                                        : 'ghost'
                                }
                                className="h-8 px-2.5 text-xs text-amber-600 dark:text-amber-400"
                                onClick={() => setStatusFilter('not_marked')}
                            >
                                Not Marked
                            </Button>
                        </div>
                    </div>

                    {/* Participants Table */}
                    <div className="mt-2 flex-1 overflow-y-auto pr-2">
                        {activeParticipantsList.length === 0 ? (
                            <div className="py-12 text-center text-sm text-muted-foreground">
                                No participants found matching criteria.
                            </div>
                        ) : (
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b text-xs text-muted-foreground">
                                        <th className="py-2 text-left font-medium">
                                            Participant
                                        </th>
                                        <th className="py-2 text-left font-medium">
                                            Ticket Code
                                        </th>
                                        <th className="py-2 text-left font-medium">
                                            Status
                                        </th>
                                        <th className="py-2 text-right font-medium">
                                            Registered Date
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {activeParticipantsList.map((reg) => (
                                        <tr
                                            key={reg.id}
                                            className="border-b last:border-0 hover:bg-muted/30"
                                        >
                                            <td className="py-3">
                                                <div className="font-medium text-foreground">
                                                    {reg.user?.name ??
                                                        'Unknown Participant'}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {reg.user?.email}
                                                </div>
                                            </td>
                                            <td className="py-3 font-mono text-xs text-muted-foreground">
                                                {reg.ticket_code}
                                            </td>
                                            <td className="py-3">
                                                {reg.status === 'attended' ? (
                                                    <span className="inline-flex items-center text-xs font-medium text-emerald-600 dark:text-emerald-400">
                                                        <CheckCircle2 className="mr-1 h-3.5 w-3.5" />{' '}
                                                        Present
                                                    </span>
                                                ) : reg.status ===
                                                  'cancelled' ? (
                                                    <span className="inline-flex items-center text-xs font-medium text-rose-600 dark:text-rose-400">
                                                        <XCircle className="mr-1 h-3.5 w-3.5" />{' '}
                                                        Absent
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center text-xs font-medium text-amber-600 dark:text-amber-400">
                                                        <Clock className="mr-1 h-3.5 w-3.5" />{' '}
                                                        Not Marked
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3 text-right text-xs text-muted-foreground">
                                                {reg.registered_at
                                                    ? new Date(
                                                          reg.registered_at,
                                                      ).toLocaleDateString()
                                                    : 'N/A'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            {/* Modal 2: Start Attendance (Interactive Marking) */}
            <Dialog
                open={!!selectedEvent}
                onOpenChange={(open) => !open && setSelectedEvent(null)}
            >
                <DialogContent className="flex max-h-[90vh] max-w-3xl flex-col">
                    <DialogHeader>
                        <DialogTitle>Mark Attendance</DialogTitle>
                        <DialogDescription>
                            {selectedEvent?.title}
                        </DialogDescription>
                    </DialogHeader>

                    {/* Stats pills */}
                    <div className="flex flex-wrap gap-2 border-y py-2 text-xs">
                        <span className="rounded-md bg-muted px-2 py-1 font-medium text-muted-foreground">
                            Registered:{' '}
                            {selectedEvent?.registered_participants_count ??
                                selectedEvent?.registered_count ??
                                0}
                        </span>
                        <span className="rounded-md bg-emerald-50 px-2 py-1 font-medium text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400">
                            Present: {selectedEvent?.present_count ?? 0}
                        </span>
                        <span className="rounded-md bg-rose-50 px-2 py-1 font-medium text-rose-700 dark:bg-rose-950/30 dark:text-rose-400">
                            Absent: {selectedEvent?.absent_count ?? 0}
                        </span>
                        <span className="rounded-md bg-amber-50 px-2 py-1 font-medium text-amber-700 dark:bg-amber-950/30 dark:text-amber-400">
                            Not Marked: {selectedEvent?.not_marked_count ?? 0}
                        </span>
                    </div>

                    {/* Filter / Search inside modal */}
                    <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
                        <div className="relative flex-1">
                            <Search className="absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Search participants by name, email, or ticket code..."
                                value={participantSearch}
                                onChange={(e) =>
                                    setParticipantSearch(e.target.value)
                                }
                                className="h-8 pl-9 text-xs"
                            />
                        </div>
                        <div className="flex gap-1">
                            <Button
                                size="sm"
                                variant={
                                    statusFilter === 'all'
                                        ? 'secondary'
                                        : 'ghost'
                                }
                                className="h-8 px-2.5 text-xs"
                                onClick={() => setStatusFilter('all')}
                            >
                                All
                            </Button>
                            <Button
                                size="sm"
                                variant={
                                    statusFilter === 'not_marked'
                                        ? 'secondary'
                                        : 'ghost'
                                }
                                className="h-8 px-2.5 text-xs text-amber-600 dark:text-amber-400"
                                onClick={() => setStatusFilter('not_marked')}
                            >
                                Not Marked
                            </Button>
                            <Button
                                size="sm"
                                variant={
                                    statusFilter === 'present'
                                        ? 'secondary'
                                        : 'ghost'
                                }
                                className="h-8 px-2.5 text-xs text-emerald-600 dark:text-emerald-400"
                                onClick={() => setStatusFilter('present')}
                            >
                                Present
                            </Button>
                            <Button
                                size="sm"
                                variant={
                                    statusFilter === 'absent'
                                        ? 'secondary'
                                        : 'ghost'
                                }
                                className="h-8 px-2.5 text-xs text-rose-600 dark:text-rose-400"
                                onClick={() => setStatusFilter('absent')}
                            >
                                Absent
                            </Button>
                        </div>
                    </div>

                    {/* Interactive Attendance Marking Table */}
                    <div className="mt-2 flex-1 overflow-y-auto pr-2">
                        {activeParticipantsList.length === 0 ? (
                            <div className="py-12 text-center text-sm text-muted-foreground">
                                No participants found matching criteria.
                            </div>
                        ) : (
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b text-xs text-muted-foreground">
                                        <th className="py-2 text-left font-medium">
                                            Participant
                                        </th>
                                        <th className="py-2 text-left font-medium">
                                            Current Status
                                        </th>
                                        <th className="py-2 text-right font-medium">
                                            Mark Attendance
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {activeParticipantsList.map((reg) => {
                                        const isUpdating =
                                            updatingRegId === reg.id;

                                        return (
                                            <tr
                                                key={reg.id}
                                                className="border-b last:border-0 hover:bg-muted/30"
                                            >
                                                <td className="py-3">
                                                    <div className="font-medium">
                                                        {reg.user?.name ??
                                                            'Unknown Participant'}
                                                    </div>
                                                    <div className="font-mono text-xs text-muted-foreground">
                                                        {reg.ticket_code}
                                                    </div>
                                                </td>
                                                <td className="py-3">
                                                    {reg.status ===
                                                    'attended' ? (
                                                        <span className="inline-flex items-center text-xs font-medium text-emerald-600 dark:text-emerald-400">
                                                            <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                                                            Present
                                                        </span>
                                                    ) : reg.status ===
                                                      'cancelled' ? (
                                                        <span className="inline-flex items-center text-xs font-medium text-rose-600 dark:text-rose-400">
                                                            <XCircle className="mr-1 h-3.5 w-3.5" />
                                                            Absent
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center text-xs font-medium text-amber-600 dark:text-amber-400">
                                                            <Clock className="mr-1 h-3.5 w-3.5" />
                                                            Not Marked
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-3 text-right">
                                                    <div className="flex justify-end gap-1">
                                                        <Button
                                                            variant={
                                                                reg.status ===
                                                                'attended'
                                                                    ? 'default'
                                                                    : 'ghost'
                                                            }
                                                            size="sm"
                                                            className={`h-8 text-xs ${
                                                                reg.status ===
                                                                'attended'
                                                                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                                                    : 'text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950'
                                                            }`}
                                                            onClick={() =>
                                                                markAttendance(
                                                                    reg.id,
                                                                    'attended',
                                                                )
                                                            }
                                                            disabled={
                                                                isUpdating ||
                                                                reg.status ===
                                                                    'attended'
                                                            }
                                                        >
                                                            {isUpdating ? (
                                                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                            ) : (
                                                                'Present'
                                                            )}
                                                        </Button>

                                                        <Button
                                                            variant={
                                                                reg.status ===
                                                                'cancelled'
                                                                    ? 'destructive'
                                                                    : 'ghost'
                                                            }
                                                            size="sm"
                                                            className={`h-8 text-xs ${
                                                                reg.status ===
                                                                'cancelled'
                                                                    ? ''
                                                                    : 'text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950'
                                                            }`}
                                                            onClick={() =>
                                                                markAttendance(
                                                                    reg.id,
                                                                    'cancelled',
                                                                )
                                                            }
                                                            disabled={
                                                                isUpdating ||
                                                                reg.status ===
                                                                    'cancelled'
                                                            }
                                                        >
                                                            {isUpdating ? (
                                                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                            ) : (
                                                                'Absent'
                                                            )}
                                                        </Button>

                                                        {reg.status !==
                                                            'registered' && (
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="h-8 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
                                                                onClick={() =>
                                                                    markAttendance(
                                                                        reg.id,
                                                                        'registered',
                                                                    )
                                                                }
                                                                disabled={
                                                                    isUpdating
                                                                }
                                                                title="Reset to Not Marked"
                                                            >
                                                                Reset
                                                            </Button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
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
