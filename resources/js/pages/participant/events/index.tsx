import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import {
    Calendar,
    CheckCircle2,
    Clock,
    Eye,
    MapPin,
    Search,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import type { BreadcrumbItem } from '@/types';
import type { Event, PaginatedData } from '@/types/event';
import { Pagination } from '@/components/pagination';

type Props = {
    events: PaginatedData<Event>;
    categories: string[];
    filters: {
        search?: string;
        category?: string;
    };
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'User Dashboard', href: '/participant/dashboard' },
    { title: 'Browse Events', href: '/participant/events' },
];

export default function ParticipantEventsIndex({
    events,
    categories,
    filters,
}: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [selectedCategory, setSelectedCategory] = useState(
        filters.category || 'all',
    );

    const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/participant/events',
            {
                search,
                category:
                    selectedCategory === 'all' ? undefined : selectedCategory,
            },
            { preserveState: true },
        );
    };

    const handleCategoryClick = (cat: string) => {
        setSelectedCategory(cat);
        router.get(
            '/participant/events',
            {
                search: search || undefined,
                category: cat === 'all' ? undefined : cat,
            },
            { preserveState: true },
        );
    };

    const handleRegister = (eventId: number) => {
        router.post(
            `/participant/events/${eventId}/register`,
            {},
            {
                onSuccess: () => {
                    if (selectedEvent) {
                        setSelectedEvent((prev) =>
                            prev ? { ...prev, is_registered: true } : null,
                        );
                    }
                },
            },
        );
    };

    const handleCancelRegistration = (eventId: number) => {
        router.delete(`/participant/events/${eventId}/register`, {
            onSuccess: () => {
                if (selectedEvent) {
                    setSelectedEvent((prev) =>
                        prev ? { ...prev, is_registered: false } : null,
                    );
                }
            },
        });
    };

    return (
        <>
            <Head title="Browse Events" />

            <div className="flex-1 space-y-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-2">
                    <h1 className="text-2xl font-bold tracking-tight">
                        Explore & Register for Events
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Find top upcoming tech conventions, interactive
                        workshops, and masterclasses.
                    </p>
                </div>

                {/* Search & Category Pills */}
                <div className="space-y-4">
                    <form onSubmit={handleSearch} className="flex gap-2">
                        <div className="relative flex-1">
                            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Search by title, location, description..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-9"
                            />
                        </div>
                        <Button type="submit">Search</Button>
                    </form>

                    {/* Category Filter Pills */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Button
                            variant={
                                selectedCategory === 'all'
                                    ? 'default'
                                    : 'outline'
                            }
                            size="sm"
                            className="rounded-full text-xs"
                            onClick={() => handleCategoryClick('all')}
                        >
                            All Categories
                        </Button>
                        {categories.map((cat) => (
                            <Button
                                key={cat}
                                variant={
                                    selectedCategory === cat
                                        ? 'default'
                                        : 'outline'
                                }
                                size="sm"
                                className="rounded-full text-xs"
                                onClick={() => handleCategoryClick(cat)}
                            >
                                {cat}
                            </Button>
                        ))}
                    </div>
                </div>

                {/* Event Cards Grid */}
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {events.data.length === 0 ? (
                        <div className="col-span-full py-16 text-center text-muted-foreground">
                            No events currently match your search or filter.
                        </div>
                    ) : (
                        events.data.map((evt) => {
                            const isFull = (evt.available_seats ?? 0) <= 0;

                            return (
                                <Card
                                    key={evt.id}
                                    className="flex flex-col justify-between overflow-hidden shadow-sm transition-shadow hover:shadow-md"
                                >
                                    <div>
                                        {evt.image_url ? (
                                            <img
                                                src={evt.image_url}
                                                alt={evt.title}
                                                className="h-44 w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-44 w-full items-center justify-center bg-gradient-to-r from-blue-700 to-indigo-800 text-white">
                                                <Calendar className="h-10 w-10 opacity-50" />
                                            </div>
                                        )}

                                        <CardHeader className="p-4 pb-2">
                                            <div className="flex items-center justify-between gap-2">
                                                <Badge
                                                    variant="secondary"
                                                    className="text-xs"
                                                >
                                                    {evt.category}
                                                </Badge>
                                                <Badge
                                                    variant="outline"
                                                    className={
                                                        isFull
                                                            ? 'border-rose-200 bg-rose-50 text-rose-700'
                                                            : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                                    }
                                                >
                                                    {isFull
                                                        ? 'Event Full'
                                                        : `${evt.available_seats} Seats Left`}
                                                </Badge>
                                            </div>

                                            <CardTitle className="mt-2 line-clamp-1 text-lg font-bold">
                                                {evt.title}
                                            </CardTitle>
                                        </CardHeader>

                                        <CardContent className="space-y-2 p-4 pt-0 text-xs text-muted-foreground">
                                            <p className="line-clamp-2">
                                                {evt.description}
                                            </p>

                                            <div className="flex items-center gap-1.5 pt-1">
                                                <Clock className="h-3.5 w-3.5 text-primary" />
                                                <span>
                                                    {new Date(
                                                        evt.event_date,
                                                    ).toLocaleString()}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-1.5">
                                                <MapPin className="h-3.5 w-3.5 text-primary" />
                                                <span className="truncate">
                                                    {evt.location}
                                                </span>
                                            </div>
                                        </CardContent>
                                    </div>

                                    <div className="flex items-center gap-2 p-4 pt-0">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="flex-1"
                                            onClick={() =>
                                                setSelectedEvent(evt)
                                            }
                                        >
                                            <Eye className="mr-1.5 h-3.5 w-3.5" />{' '}
                                            Details
                                        </Button>

                                        {evt.is_registered ? (
                                            <Button
                                                variant="secondary"
                                                size="sm"
                                                className="flex-1 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-950 dark:text-emerald-200"
                                                onClick={() =>
                                                    handleCancelRegistration(
                                                        evt.id,
                                                    )
                                                }
                                            >
                                                <CheckCircle2 className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                                                Registered
                                            </Button>
                                        ) : (
                                            <Button
                                                size="sm"
                                                className="flex-1"
                                                disabled={isFull}
                                                onClick={() =>
                                                    handleRegister(evt.id)
                                                }
                                            >
                                                {isFull
                                                    ? 'Sold Out'
                                                    : 'Register Now'}
                                            </Button>
                                        )}
                                    </div>
                                </Card>
                            );
                        })
                    )}
                </div>

                <Pagination pagination={events} itemName="events" />
            </div>

            {/* Event Details Dialog */}
            <Dialog
                open={!!selectedEvent}
                onOpenChange={(open) => !open && setSelectedEvent(null)}
            >
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <div className="mb-1 flex items-center gap-2">
                            <Badge variant="secondary">
                                {selectedEvent?.category}
                            </Badge>
                            <Badge variant="outline">
                                Capacity: {selectedEvent?.capacity}
                            </Badge>
                        </div>
                        <DialogTitle className="text-xl">
                            {selectedEvent?.title}
                        </DialogTitle>
                    </DialogHeader>

                    {selectedEvent?.image_url && (
                        <img
                            src={selectedEvent.image_url}
                            alt={selectedEvent.title}
                            className="h-48 w-full rounded-lg object-cover"
                        />
                    )}

                    <div className="space-y-3 text-sm">
                        <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/30 p-3 text-xs">
                            <div>
                                <span className="font-semibold text-muted-foreground">
                                    Date & Time:
                                </span>
                                <p className="mt-0.5 font-medium text-foreground">
                                    {selectedEvent?.event_date
                                        ? new Date(
                                              selectedEvent.event_date,
                                          ).toLocaleString()
                                        : ''}
                                </p>
                            </div>
                            <div>
                                <span className="font-semibold text-muted-foreground">
                                    Location:
                                </span>
                                <p className="mt-0.5 font-medium text-foreground">
                                    {selectedEvent?.location}
                                </p>
                            </div>
                        </div>

                        <div>
                            <h4 className="mb-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                About this Event
                            </h4>
                            <p className="leading-relaxed text-muted-foreground">
                                {selectedEvent?.description}
                            </p>
                        </div>
                    </div>

                    <DialogFooter className="mt-4">
                        <Button
                            variant="outline"
                            onClick={() => setSelectedEvent(null)}
                        >
                            Close
                        </Button>

                        {selectedEvent?.is_registered ? (
                            <Button
                                variant="destructive"
                                onClick={() => {
                                    if (selectedEvent) {
                                        handleCancelRegistration(
                                            selectedEvent.id,
                                        );
                                    }
                                }}
                            >
                                Cancel Registration
                            </Button>
                        ) : (
                            <Button
                                disabled={
                                    (selectedEvent?.available_seats ?? 0) <= 0
                                }
                                onClick={() => {
                                    if (selectedEvent) {
                                        handleRegister(selectedEvent.id);
                                    }
                                }}
                            >
                                Confirm Registration
                            </Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

ParticipantEventsIndex.layout = {
    breadcrumbs,
};
