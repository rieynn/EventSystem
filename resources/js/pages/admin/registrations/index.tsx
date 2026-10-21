import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Search, CheckCircle, XCircle, UserCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type { BreadcrumbItem } from '@/types';
import type { EventRegistration, PaginatedData } from '@/types/event';
import { Pagination } from '@/components/pagination';

type Props = {
    registrations: PaginatedData<EventRegistration>;
    events: { id: number; title: string }[];
    filters: {
        search?: string;
        event_id?: string;
        status?: string;
    };
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin Dashboard', href: '/admin/dashboard' },
    { title: 'Registration Management', href: '/admin/registrations' },
];

export default function RegistrationsIndex({
    registrations,
    events,
    filters,
}: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [eventFilter, setEventFilter] = useState(filters.event_id || 'all');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/registrations',
            {
                search,
                event_id: eventFilter === 'all' ? undefined : eventFilter,
                status: statusFilter === 'all' ? undefined : statusFilter,
            },
            { preserveState: true },
        );
    };

    const updateStatus = (registration: EventRegistration, status: string) => {
        router.put(
            `/admin/registrations/${registration.id}`,
            { status },
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="Registration Management" />

            <div className="flex-1 space-y-6 p-4 md:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            Registration Management
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            View and manage participant event registrations.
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
                                    placeholder="Search participant name or email..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="pl-9"
                                />
                            </div>

                            <div className="w-full md:w-56">
                                <Select
                                    value={eventFilter}
                                    onValueChange={setEventFilter}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Event" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">
                                            All Events
                                        </SelectItem>
                                        {events.map((event) => (
                                            <SelectItem
                                                key={event.id}
                                                value={event.id.toString()}
                                            >
                                                {event.title}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="w-full md:w-44">
                                <Select
                                    value={statusFilter}
                                    onValueChange={setStatusFilter}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">
                                            All Status
                                        </SelectItem>
                                        <SelectItem value="registered">
                                            Registered
                                        </SelectItem>
                                        <SelectItem value="attended">
                                            Attended
                                        </SelectItem>
                                        <SelectItem value="cancelled">
                                            Cancelled
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <Button type="submit" variant="secondary">
                                Filter
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <div className="overflow-hidden rounded-md border bg-card text-card-foreground shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-muted/50 text-muted-foreground">
                                <tr>
                                    <th className="h-10 px-4 text-left font-medium">
                                        Participant
                                    </th>
                                    <th className="h-10 px-4 text-left font-medium">
                                        Event
                                    </th>
                                    <th className="h-10 px-4 text-left font-medium">
                                        Ticket Code
                                    </th>
                                    <th className="h-10 px-4 text-left font-medium">
                                        Registered At
                                    </th>
                                    <th className="h-10 px-4 text-left font-medium">
                                        Status
                                    </th>
                                    <th className="h-10 px-4 text-right font-medium">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {registrations.data.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="h-24 text-center text-muted-foreground"
                                        >
                                            No registrations found.
                                        </td>
                                    </tr>
                                ) : (
                                    registrations.data.map((reg) => (
                                        <tr
                                            key={reg.id}
                                            className="border-b transition-colors hover:bg-muted/50"
                                        >
                                            <td className="p-4 align-middle">
                                                <div className="font-medium">
                                                    {reg.user?.name}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {reg.user?.email}
                                                </div>
                                            </td>
                                            <td className="p-4 align-middle font-medium">
                                                {reg.event?.title}
                                            </td>
                                            <td className="p-4 align-middle">
                                                <Badge
                                                    variant="outline"
                                                    className="font-mono text-xs"
                                                >
                                                    {reg.ticket_code}
                                                </Badge>
                                            </td>
                                            <td className="p-4 align-middle text-xs text-muted-foreground">
                                                {new Date(
                                                    reg.registered_at,
                                                ).toLocaleString()}
                                            </td>
                                            <td className="p-4 align-middle">
                                                <Badge
                                                    variant={
                                                        reg.status ===
                                                        'registered'
                                                            ? 'default'
                                                            : reg.status ===
                                                                'attended'
                                                              ? 'outline'
                                                              : 'destructive'
                                                    }
                                                    className="font-normal capitalize"
                                                >
                                                    {reg.status}
                                                </Badge>
                                            </td>
                                            <td className="p-4 text-right align-middle">
                                                <div className="flex items-center justify-end gap-2">
                                                    {reg.status !==
                                                        'attended' && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-8 text-xs text-emerald-600 hover:text-emerald-700"
                                                            onClick={() =>
                                                                updateStatus(
                                                                    reg,
                                                                    'attended',
                                                                )
                                                            }
                                                        >
                                                            <UserCheck className="mr-1.5 h-3.5 w-3.5" />{' '}
                                                            Attended
                                                        </Button>
                                                    )}
                                                    {reg.status ===
                                                        'registered' && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-8 text-xs text-rose-600 hover:text-rose-700"
                                                            onClick={() =>
                                                                updateStatus(
                                                                    reg,
                                                                    'cancelled',
                                                                )
                                                            }
                                                        >
                                                            <XCircle className="mr-1.5 h-3.5 w-3.5" />{' '}
                                                            Cancel
                                                        </Button>
                                                    )}
                                                    {reg.status ===
                                                        'cancelled' && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-8 text-xs text-blue-600 hover:text-blue-700"
                                                            onClick={() =>
                                                                updateStatus(
                                                                    reg,
                                                                    'registered',
                                                                )
                                                            }
                                                        >
                                                            <CheckCircle className="mr-1.5 h-3.5 w-3.5" />{' '}
                                                            Reactivate
                                                        </Button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    <Pagination
                        pagination={registrations}
                        itemName="registrations"
                        className="px-4"
                    />
                </div>
            </div>
        </>
    );
}

RegistrationsIndex.layout = {
    breadcrumbs,
};
