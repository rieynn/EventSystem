import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    CheckCircle2,
    Clock,
    MapPin,
    QrCode,
    Search,
    Ticket,
    Trash2,
} from 'lucide-react';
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
import type { BreadcrumbItem } from '@/types';
import type { EventRegistration, PaginatedData } from '@/types/event';
import { Pagination } from '@/components/pagination';

type Props = {
    registrations: PaginatedData<EventRegistration>;
    filters: {
        search?: string;
    };
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'User Dashboard', href: '/participant/dashboard' },
    { title: 'My Registered Events', href: '/participant/my-events' },
];

export default function MyEventsIndex({ registrations, filters }: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [cancellingRegistration, setCancellingRegistration] =
        useState<EventRegistration | null>(null);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/participant/my-events',
            { search },
            { preserveState: true },
        );
    };

    const handleConfirmCancel = () => {
        if (!cancellingRegistration?.event_id) return;

        router.delete(
            `/participant/events/${cancellingRegistration.event_id}/register`,
            {
                onSuccess: () => setCancellingRegistration(null),
            },
        );
    };

    return (
        <>
            <Head title="My Registered Events" />

            <div className="flex-1 space-y-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-2">
                    <h1 className="text-2xl font-bold tracking-tight">
                        My Registered Events & Tickets
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        View your confirmed event registration passes and ticket
                        codes.
                    </p>
                </div>

                {/* Search */}
                <form onSubmit={handleSearch} className="flex max-w-md gap-2">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Filter registered events..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-9"
                        />
                    </div>
                    <Button type="submit" variant="secondary">
                        Search
                    </Button>
                </form>

                {/* Tickets Grid */}
                <div className="grid gap-6 md:grid-cols-2">
                    {registrations.data.length === 0 ? (
                        <div className="col-span-full rounded-2xl border-2 border-dashed py-16 text-center text-muted-foreground">
                            <Ticket className="mx-auto mb-3 h-12 w-12 opacity-30" />
                            <p className="text-base font-semibold">
                                You haven't registered for any events yet.
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Explore upcoming workshops and tech summits to
                                claim your spot.
                            </p>
                            <Button asChild size="sm" className="mt-4">
                                <Link href="/participant/events">
                                    Browse Events Catalog
                                </Link>
                            </Button>
                        </div>
                    ) : (
                        registrations.data.map((reg) => {
                            const evt = reg.event;

                            return (
                                <Card
                                    key={reg.id}
                                    className="relative flex flex-col justify-between overflow-hidden border-2 border-primary/10 shadow-md"
                                >
                                    {/* Ticket Top Banner */}
                                    <div className="flex items-center justify-between bg-gradient-to-r from-blue-600 to-indigo-700 p-4 text-white">
                                        <div className="flex items-center gap-2">
                                            <Ticket className="h-5 w-5" />
                                            <span className="font-mono text-xs font-bold tracking-wider">
                                                {reg.ticket_code}
                                            </span>
                                        </div>
                                        <Badge
                                            variant="secondary"
                                            className="border-white/30 bg-white/20 text-[10px] text-white"
                                        >
                                            {reg.status}
                                        </Badge>
                                    </div>

                                    {/* Ticket Body */}
                                    <CardContent className="space-y-4 p-5">
                                        <div>
                                            <Badge
                                                variant="outline"
                                                className="mb-1 text-[10px]"
                                            >
                                                {evt?.category}
                                            </Badge>
                                            <h3 className="line-clamp-1 text-lg font-bold">
                                                {evt?.title}
                                            </h3>
                                        </div>

                                        <div className="space-y-1.5 text-xs text-muted-foreground">
                                            <div className="flex items-center gap-2">
                                                <Clock className="h-3.5 w-3.5 text-primary" />
                                                <span>
                                                    {evt?.event_date
                                                        ? new Date(
                                                              evt.event_date,
                                                          ).toLocaleString()
                                                        : 'TBA'}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <MapPin className="h-3.5 w-3.5 text-primary" />
                                                <span className="truncate">
                                                    {evt?.location}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-2 pt-1 text-[11px] text-muted-foreground">
                                                <span>
                                                    Registered on:{' '}
                                                    {new Date(
                                                        reg.registered_at,
                                                    ).toLocaleDateString()}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Ticket Barcode / QR Simulation */}
                                        <div className="flex items-center justify-between rounded-lg border bg-muted/40 p-3">
                                            <div className="flex items-center gap-2">
                                                <QrCode className="h-8 w-8 text-foreground" />
                                                <div>
                                                    <span className="block text-[10px] font-semibold text-muted-foreground uppercase">
                                                        Entry Pass
                                                    </span>
                                                    <span className="font-mono text-xs font-bold text-foreground">
                                                        {reg.ticket_code}
                                                    </span>
                                                </div>
                                            </div>
                                            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                                        </div>
                                    </CardContent>

                                    {/* Footer Actions */}
                                    <div className="mt-auto flex items-center justify-between border-t border-muted/50 p-4 pt-0">
                                        <Button
                                            asChild
                                            variant="ghost"
                                            size="sm"
                                            className="text-xs"
                                        >
                                            <Link
                                                href={`/participant/events/${evt?.id}`}
                                            >
                                                View Event Details
                                            </Link>
                                        </Button>

                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="text-xs text-rose-600 hover:text-rose-700"
                                            onClick={() =>
                                                setCancellingRegistration(reg)
                                            }
                                        >
                                            <Trash2 className="mr-1.5 h-3.5 w-3.5" />{' '}
                                            Cancel Ticket
                                        </Button>
                                    </div>
                                </Card>
                            );
                        })
                    )}
                </div>

                <Pagination pagination={registrations} itemName="tickets" />
            </div>

            {/* Cancel Registration Confirmation */}
            <Dialog
                open={!!cancellingRegistration}
                onOpenChange={(open) =>
                    !open && setCancellingRegistration(null)
                }
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Cancel Registration</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to cancel your ticket for{' '}
                            <span className="font-semibold text-foreground">
                                {cancellingRegistration?.event?.title}
                            </span>
                            ? Your seat will be released for other participants.
                        </DialogDescription>
                    </DialogHeader>

                    <DialogFooter className="mt-4">
                        <Button
                            variant="outline"
                            onClick={() => setCancellingRegistration(null)}
                        >
                            Keep Ticket
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleConfirmCancel}
                        >
                            Confirm Cancellation
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

MyEventsIndex.layout = {
    breadcrumbs,
};
