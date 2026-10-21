import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Activity,
    Check,
    Edit2,
    History,
    Plus,
    Search,
    Trash2,
    Users,
    X,
} from 'lucide-react';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type { BreadcrumbItem } from '@/types';
import type { Event, EventStatus, PaginatedData } from '@/types/event';
import { Pagination } from '@/components/pagination';

type Props = {
    events: PaginatedData<Event>;
    categories: string[];
    filters: {
        search?: string;
        category?: string;
        status?: string;
    };
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin Dashboard', href: '/admin/dashboard' },
    { title: 'Event Management', href: '/admin/events' },
];

export default function EventsIndex({ events, categories, filters }: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [categoryFilter, setCategoryFilter] = useState(
        filters.category || 'all',
    );
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');

    // Dialog states
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [editingEvent, setEditingEvent] = useState<Event | null>(null);
    const [deletingEvent, setDeletingEvent] = useState<Event | null>(null);
    const [viewingAttendeesEvent, setViewingAttendeesEvent] =
        useState<Event | null>(null);

    // Event History state
    const [historyEvent, setHistoryEvent] = useState<Event | null>(null);
    const [eventHistoryLogs, setEventHistoryLogs] = useState<any[]>([]);
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);

    const openHistoryModal = async (event: Event) => {
        setHistoryEvent(event);
        setIsLoadingHistory(true);
        setEventHistoryLogs([]);

        try {
            const res = await fetch(`/admin/events/${event.id}/history`);
            if (res.ok) {
                const data = await res.json();
                setEventHistoryLogs(data.history || []);
            }
        } catch (err) {
            console.error('Failed to load event history:', err);
        } finally {
            setIsLoadingHistory(false);
        }
    };

    // Form for Create Event
    const createForm = useForm({
        title: '',
        description: '',
        category: 'Technology',
        location: '',
        event_date: '',
        end_date: '',
        capacity: 100,
        status: 'published' as EventStatus,
        image_url: '',
    });

    // Form for Edit Event
    const editForm = useForm({
        title: '',
        description: '',
        category: 'Technology',
        location: '',
        event_date: '',
        end_date: '',
        capacity: 100,
        status: 'published' as EventStatus,
        image_url: '',
    });

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/events',
            {
                search,
                category: categoryFilter === 'all' ? undefined : categoryFilter,
                status: statusFilter === 'all' ? undefined : statusFilter,
            },
            { preserveState: true },
        );
    };

    const handleCreateEvent = (e: React.FormEvent) => {
        e.preventDefault();
        createForm.post('/admin/events', {
            onSuccess: () => {
                setIsCreateOpen(false);
                createForm.reset();
            },
        });
    };

    const openEditModal = (event: Event) => {
        setEditingEvent(event);

        // Format dates for datetime-local input
        const formatDate = (dateStr?: string | null) => {
            if (!dateStr) return '';
            const d = new Date(dateStr);
            return d.toISOString().slice(0, 16);
        };

        editForm.setData({
            title: event.title,
            description: event.description,
            category: event.category,
            location: event.location,
            event_date: formatDate(event.event_date),
            end_date: formatDate(event.end_date),
            capacity: event.capacity,
            status: event.status,
            image_url: event.image_url ?? '',
        });
    };

    const handleUpdateEvent = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingEvent) return;

        editForm.put(`/admin/events/${editingEvent.id}`, {
            onSuccess: () => {
                setEditingEvent(null);
                editForm.reset();
            },
        });
    };

    const handleDeleteEvent = () => {
        if (!deletingEvent) return;
        router.delete(`/admin/events/${deletingEvent.id}`, {
            onSuccess: () => setDeletingEvent(null),
        });
    };

    const handleUpdateStatus = (event: Event, status: EventStatus) => {
        router.put(
            `/admin/events/${event.id}`,
            {
                title: event.title,
                description: event.description,
                category: event.category,
                location: event.location,
                event_date: event.event_date,
                end_date: event.end_date ?? null,
                capacity: event.capacity,
                image_url: event.image_url ?? null,
                status,
            },
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="Event Management" />

            <div className="flex-1 space-y-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            Event Management
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Create, update, monitor capacity, and manage all
                            events.
                        </p>
                    </div>

                    <Button onClick={() => setIsCreateOpen(true)}>
                        <Plus className="mr-2 h-4 w-4" /> Create Event
                    </Button>
                </div>

                {/* Filters */}
                <Card>
                    <CardContent className="pt-6">
                        <form
                            onSubmit={handleSearch}
                            className="flex flex-col gap-4 md:flex-row md:items-center"
                        >
                            <div className="relative flex-1">
                                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    placeholder="Search events by title, description, location..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="pl-9"
                                />
                            </div>

                            <div className="w-full md:w-44">
                                <Select
                                    value={categoryFilter}
                                    onValueChange={(val) =>
                                        setCategoryFilter(val)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Category" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">
                                            All Categories
                                        </SelectItem>
                                        {categories.map((cat) => (
                                            <SelectItem key={cat} value={cat}>
                                                {cat}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="w-full md:w-44">
                                <Select
                                    value={statusFilter}
                                    onValueChange={(val) =>
                                        setStatusFilter(val)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">
                                            All Status
                                        </SelectItem>
                                        <SelectItem value="draft">
                                            Draft
                                        </SelectItem>
                                        <SelectItem value="published">
                                            Published
                                        </SelectItem>
                                        <SelectItem value="completed">
                                            Completed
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

                {/* Event Table */}
                <div className="overflow-hidden rounded-md border bg-card text-card-foreground shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-muted/50 text-muted-foreground">
                                <tr>
                                    <th className="h-10 px-4 text-left font-medium">
                                        Event
                                    </th>
                                    <th className="h-10 px-4 text-left font-medium">
                                        Category
                                    </th>
                                    <th className="h-10 px-4 text-left font-medium">
                                        Date
                                    </th>
                                    <th className="h-10 px-4 text-left font-medium">
                                        Venue
                                    </th>
                                    <th className="h-10 px-4 text-left font-medium">
                                        Slots
                                    </th>
                                    <th className="h-10 px-4 text-left font-medium">
                                        Registered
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
                                {events.data.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={8}
                                            className="h-24 text-center text-muted-foreground"
                                        >
                                            No events found matching your search
                                            criteria.
                                        </td>
                                    </tr>
                                ) : (
                                    events.data.map((event) => (
                                        <tr
                                            key={event.id}
                                            className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                                        >
                                            <td className="p-4 align-middle font-medium">
                                                {event.title}
                                            </td>
                                            <td className="p-4 align-middle">
                                                <Badge
                                                    variant="secondary"
                                                    className="font-normal"
                                                >
                                                    {event.category}
                                                </Badge>
                                            </td>
                                            <td className="p-4 align-middle text-muted-foreground">
                                                {new Date(
                                                    event.event_date,
                                                ).toLocaleDateString()}
                                            </td>
                                            <td className="p-4 align-middle text-muted-foreground">
                                                {event.location}
                                            </td>
                                            <td className="p-4 align-middle text-muted-foreground">
                                                {event.capacity}
                                            </td>
                                            <td className="p-4 align-middle">
                                                <div className="flex items-center gap-2">
                                                    <span>
                                                        {event.registered_count}
                                                    </span>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-6 w-6 rounded-full"
                                                        onClick={() =>
                                                            setViewingAttendeesEvent(
                                                                event,
                                                            )
                                                        }
                                                        title="View Attendees"
                                                    >
                                                        <Users className="h-3.5 w-3.5" />
                                                    </Button>
                                                </div>
                                            </td>
                                            <td className="p-4 align-middle">
                                                <Badge
                                                    variant={
                                                        event.status ===
                                                        'published'
                                                            ? 'default'
                                                            : event.status ===
                                                                'completed'
                                                              ? 'outline'
                                                              : event.status ===
                                                                  'draft'
                                                                ? 'secondary'
                                                                : 'destructive'
                                                    }
                                                    className="font-normal capitalize"
                                                >
                                                    {event.status}
                                                </Badge>
                                            </td>
                                            <td className="p-4 text-right align-middle">
                                                <div className="flex items-center justify-end gap-2">
                                                    {event.status ===
                                                        'draft' && (
                                                        <>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="h-8 text-xs text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950/50"
                                                                onClick={() =>
                                                                    handleUpdateStatus(
                                                                        event,
                                                                        'published',
                                                                    )
                                                                }
                                                                title="Approve & Publish"
                                                            >
                                                                <Check className="mr-1.5 h-3.5 w-3.5" />{' '}
                                                                Approve
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="h-8 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/50"
                                                                onClick={() =>
                                                                    handleUpdateStatus(
                                                                        event,
                                                                        'cancelled',
                                                                    )
                                                                }
                                                                title="Reject & Cancel"
                                                            >
                                                                <X className="mr-1.5 h-3.5 w-3.5" />{' '}
                                                                Reject
                                                            </Button>
                                                        </>
                                                    )}
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-8 text-xs text-indigo-400 hover:bg-indigo-950/40 hover:text-indigo-300"
                                                        onClick={() =>
                                                            openHistoryModal(
                                                                event,
                                                            )
                                                        }
                                                    >
                                                        <History className="mr-1.5 h-3.5 w-3.5" />{' '}
                                                        History
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-8 text-xs"
                                                        onClick={() =>
                                                            openEditModal(event)
                                                        }
                                                    >
                                                        <Edit2 className="mr-1.5 h-3.5 w-3.5" />{' '}
                                                        Edit
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-8 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/50"
                                                        onClick={() =>
                                                            setDeletingEvent(
                                                                event,
                                                            )
                                                        }
                                                    >
                                                        <Trash2 className="mr-1.5 h-3.5 w-3.5" />{' '}
                                                        Remove
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    <Pagination
                        pagination={events}
                        itemName="events"
                        className="px-4"
                    />
                </div>
            </div>

            {/* Create Event Dialog */}
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Create New Event</DialogTitle>
                        <DialogDescription>
                            Fill in details to publish a new event for
                            participants.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleCreateEvent} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="title">Event Title</Label>
                            <Input
                                id="title"
                                required
                                value={createForm.data.title}
                                onChange={(e) =>
                                    createForm.setData('title', e.target.value)
                                }
                            />
                            <InputError message={createForm.errors.title} />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="category">Category</Label>
                                <Input
                                    id="category"
                                    required
                                    placeholder="Technology, Design, etc."
                                    value={createForm.data.category}
                                    onChange={(e) =>
                                        createForm.setData(
                                            'category',
                                            e.target.value,
                                        )
                                    }
                                />
                                <InputError
                                    message={createForm.errors.category}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label>Status</Label>
                                <Select
                                    value={createForm.data.status}
                                    onValueChange={(val) =>
                                        createForm.setData(
                                            'status',
                                            val as EventStatus,
                                        )
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="published">
                                            Published
                                        </SelectItem>
                                        <SelectItem value="draft">
                                            Draft
                                        </SelectItem>
                                        <SelectItem value="completed">
                                            Completed
                                        </SelectItem>
                                        <SelectItem value="cancelled">
                                            Cancelled
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="location">Location / Venue</Label>
                            <Input
                                id="location"
                                required
                                placeholder="Main Auditorium or Online Link"
                                value={createForm.data.location}
                                onChange={(e) =>
                                    createForm.setData(
                                        'location',
                                        e.target.value,
                                    )
                                }
                            />
                            <InputError message={createForm.errors.location} />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="event_date">
                                    Start Date & Time
                                </Label>
                                <Input
                                    id="event_date"
                                    type="datetime-local"
                                    required
                                    value={createForm.data.event_date}
                                    onChange={(e) =>
                                        createForm.setData(
                                            'event_date',
                                            e.target.value,
                                        )
                                    }
                                />
                                <InputError
                                    message={createForm.errors.event_date}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="end_date">
                                    End Date & Time
                                </Label>
                                <Input
                                    id="end_date"
                                    type="datetime-local"
                                    value={createForm.data.end_date}
                                    onChange={(e) =>
                                        createForm.setData(
                                            'end_date',
                                            e.target.value,
                                        )
                                    }
                                />
                                <InputError
                                    message={createForm.errors.end_date}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="capacity">
                                    Participant Capacity
                                </Label>
                                <Input
                                    id="capacity"
                                    type="number"
                                    min={1}
                                    required
                                    value={createForm.data.capacity}
                                    onChange={(e) =>
                                        createForm.setData(
                                            'capacity',
                                            parseInt(e.target.value) || 1,
                                        )
                                    }
                                />
                                <InputError
                                    message={createForm.errors.capacity}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="image_url">
                                    Banner Image URL (Optional)
                                </Label>
                                <Input
                                    id="image_url"
                                    placeholder="https://..."
                                    value={createForm.data.image_url}
                                    onChange={(e) =>
                                        createForm.setData(
                                            'image_url',
                                            e.target.value,
                                        )
                                    }
                                />
                                <InputError
                                    message={createForm.errors.image_url}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="description">
                                Event Description
                            </Label>
                            <textarea
                                id="description"
                                required
                                rows={4}
                                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
                                value={createForm.data.description}
                                onChange={(e) =>
                                    createForm.setData(
                                        'description',
                                        e.target.value,
                                    )
                                }
                            />
                            <InputError
                                message={createForm.errors.description}
                            />
                        </div>

                        <DialogFooter className="mt-6">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsCreateOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={createForm.processing}
                            >
                                Create Event
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Edit Event Dialog */}
            <Dialog
                open={!!editingEvent}
                onOpenChange={(open) => !open && setEditingEvent(null)}
            >
                <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Edit Event</DialogTitle>
                        <DialogDescription>
                            Update event details, status, or capacity.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleUpdateEvent} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="edit-title">Event Title</Label>
                            <Input
                                id="edit-title"
                                required
                                value={editForm.data.title}
                                onChange={(e) =>
                                    editForm.setData('title', e.target.value)
                                }
                            />
                            <InputError message={editForm.errors.title} />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="edit-category">Category</Label>
                                <Input
                                    id="edit-category"
                                    required
                                    value={editForm.data.category}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'category',
                                            e.target.value,
                                        )
                                    }
                                />
                                <InputError
                                    message={editForm.errors.category}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label>Status</Label>
                                <Select
                                    value={editForm.data.status}
                                    onValueChange={(val) =>
                                        editForm.setData(
                                            'status',
                                            val as EventStatus,
                                        )
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="published">
                                            Published
                                        </SelectItem>
                                        <SelectItem value="draft">
                                            Draft
                                        </SelectItem>
                                        <SelectItem value="completed">
                                            Completed
                                        </SelectItem>
                                        <SelectItem value="cancelled">
                                            Cancelled
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="edit-location">
                                Location / Venue
                            </Label>
                            <Input
                                id="edit-location"
                                required
                                value={editForm.data.location}
                                onChange={(e) =>
                                    editForm.setData('location', e.target.value)
                                }
                            />
                            <InputError message={editForm.errors.location} />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="edit-event_date">
                                    Start Date & Time
                                </Label>
                                <Input
                                    id="edit-event_date"
                                    type="datetime-local"
                                    required
                                    value={editForm.data.event_date}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'event_date',
                                            e.target.value,
                                        )
                                    }
                                />
                                <InputError
                                    message={editForm.errors.event_date}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="edit-end_date">
                                    End Date & Time
                                </Label>
                                <Input
                                    id="edit-end_date"
                                    type="datetime-local"
                                    value={editForm.data.end_date}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'end_date',
                                            e.target.value,
                                        )
                                    }
                                />
                                <InputError
                                    message={editForm.errors.end_date}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="edit-capacity">
                                    Participant Capacity
                                </Label>
                                <Input
                                    id="edit-capacity"
                                    type="number"
                                    min={1}
                                    required
                                    value={editForm.data.capacity}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'capacity',
                                            parseInt(e.target.value) || 1,
                                        )
                                    }
                                />
                                <InputError
                                    message={editForm.errors.capacity}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="edit-image_url">
                                    Image URL
                                </Label>
                                <Input
                                    id="edit-image_url"
                                    value={editForm.data.image_url}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'image_url',
                                            e.target.value,
                                        )
                                    }
                                />
                                <InputError
                                    message={editForm.errors.image_url}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="edit-description">
                                Event Description
                            </Label>
                            <textarea
                                id="edit-description"
                                required
                                rows={4}
                                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
                                value={editForm.data.description}
                                onChange={(e) =>
                                    editForm.setData(
                                        'description',
                                        e.target.value,
                                    )
                                }
                            />
                            <InputError message={editForm.errors.description} />
                        </div>

                        <DialogFooter className="mt-6">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setEditingEvent(null)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={editForm.processing}
                            >
                                Save Changes
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Attendees Modal */}
            <Dialog
                open={!!viewingAttendeesEvent}
                onOpenChange={(open) => !open && setViewingAttendeesEvent(null)}
            >
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Registered Attendees</DialogTitle>
                        <DialogDescription>
                            Event: {viewingAttendeesEvent?.title}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
                        {viewingAttendeesEvent?.registrations?.length === 0 ? (
                            <p className="py-4 text-center text-sm text-muted-foreground">
                                No participants have registered yet.
                            </p>
                        ) : (
                            viewingAttendeesEvent?.registrations?.map((reg) => (
                                <div
                                    key={reg.id}
                                    className="flex items-center justify-between rounded-lg border bg-muted/20 p-3"
                                >
                                    <div>
                                        <p className="text-sm font-medium">
                                            {reg.user?.name ?? 'User'}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {reg.user?.email}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <Badge
                                            variant="outline"
                                            className="text-xs"
                                        >
                                            {reg.ticket_code}
                                        </Badge>
                                        <p className="mt-0.5 text-[10px] text-muted-foreground">
                                            {new Date(
                                                reg.registered_at,
                                            ).toLocaleDateString()}
                                        </p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog
                open={!!deletingEvent}
                onOpenChange={(open) => !open && setDeletingEvent(null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Event</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete event{' '}
                            <span className="font-semibold text-foreground">
                                {deletingEvent?.title}
                            </span>
                            ? All associated registrations will also be removed.
                        </DialogDescription>
                    </DialogHeader>

                    <DialogFooter className="mt-4">
                        <Button
                            variant="outline"
                            onClick={() => setDeletingEvent(null)}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleDeleteEvent}
                        >
                            Confirm Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Event History Dialog */}
            <Dialog
                open={!!historyEvent}
                onOpenChange={(open) => !open && setHistoryEvent(null)}
            >
                <DialogContent className="max-h-[85vh] overflow-y-auto border-border bg-card sm:max-w-xl">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <History className="h-5 w-5 text-indigo-400" />
                            Event Change History & Timeline
                        </DialogTitle>
                        <DialogDescription>
                            Chronological history of modifications for &ldquo;
                            {historyEvent?.title}&rdquo;.
                        </DialogDescription>
                    </DialogHeader>

                    {isLoadingHistory ? (
                        <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-sm text-muted-foreground">
                            <Activity className="h-6 w-6 animate-spin text-primary" />
                            Loading event timeline...
                        </div>
                    ) : eventHistoryLogs.length === 0 ? (
                        <div className="py-10 text-center text-sm text-muted-foreground">
                            No persistent history records found for this event.
                        </div>
                    ) : (
                        <div className="relative space-y-4 pl-6 before:absolute before:top-2 before:bottom-2 before:left-2 before:w-[2px] before:bg-border/60">
                            {eventHistoryLogs.map((log) => (
                                <div key={log.id} className="group relative">
                                    <span className="absolute top-1.5 -left-6 h-2.5 w-2.5 rounded-full border border-primary/50 bg-primary" />
                                    <div className="space-y-1.5 rounded-xl border border-border/60 bg-muted/20 p-3 text-xs">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-semibold text-foreground">
                                                {log.action}
                                            </span>
                                            <span className="text-[11px] text-muted-foreground">
                                                {log.created_at_relative}
                                            </span>
                                        </div>
                                        <p className="text-muted-foreground">
                                            {log.description}
                                        </p>

                                        {/* Display changes diff if present */}
                                        {log.properties?.changes && (
                                            <div className="mt-2 space-y-1 rounded-lg border border-border/40 bg-background/50 p-2 text-[11px]">
                                                <p className="font-medium text-foreground">
                                                    Changed Attributes:
                                                </p>
                                                {Object.entries(
                                                    log.properties.changes,
                                                ).map(
                                                    ([field, vals]: [
                                                        string,
                                                        any,
                                                    ]) => (
                                                        <div
                                                            key={field}
                                                            className="flex items-center gap-2 text-muted-foreground"
                                                        >
                                                            <span className="font-mono text-xs text-primary/80 uppercase">
                                                                {field}:
                                                            </span>
                                                            <span className="text-rose-400/80 line-through">
                                                                {String(
                                                                    vals.old ??
                                                                        'empty',
                                                                )}
                                                            </span>
                                                            <span>&rarr;</span>
                                                            <span className="font-medium text-emerald-400">
                                                                {String(
                                                                    vals.new ??
                                                                        'empty',
                                                                )}
                                                            </span>
                                                        </div>
                                                    ),
                                                )}
                                            </div>
                                        )}

                                        <div className="flex items-center justify-between border-t border-border/40 pt-1 text-[10px] text-muted-foreground">
                                            <span>
                                                Action by:{' '}
                                                <strong className="text-foreground">
                                                    {log.actor}
                                                </strong>
                                            </span>
                                            <span>{log.created_at}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    <DialogFooter>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setHistoryEvent(null)}
                        >
                            Close
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

EventsIndex.layout = {
    breadcrumbs,
};
