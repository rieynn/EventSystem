import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    Calendar,
    CheckCircle2,
    Clock,
    MapPin,
    Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { Event, EventRegistration } from '@/types/event';

type Props = {
    event: Event;
    registration?: EventRegistration | null;
};

export default function ShowEvent({ event, registration }: Props) {
    const isFull = (event.available_seats ?? 0) <= 0;

    const handleRegister = () => {
        router.post(`/participant/events/${event.id}/register`);
    };

    const handleCancel = () => {
        router.delete(`/participant/events/${event.id}/register`);
    };

    return (
        <>
            <Head title={event.title} />

            <div className="mx-auto max-w-4xl flex-1 space-y-6 p-4 md:p-6">
                <Button asChild variant="ghost" size="sm" className="mb-2">
                    <Link href="/participant/events">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back to All
                        Events
                    </Link>
                </Button>

                {/* Banner / Cover */}
                <div className="relative overflow-hidden rounded-2xl border shadow-sm">
                    {event.image_url ? (
                        <img
                            src={event.image_url}
                            alt={event.title}
                            className="h-64 w-full object-cover sm:h-80"
                        />
                    ) : (
                        <div className="flex h-64 w-full items-center justify-center bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-800 text-white sm:h-80">
                            <Calendar className="h-16 w-16 opacity-40" />
                        </div>
                    )}
                </div>

                {/* Main Event Card Info */}
                <div className="grid gap-6 md:grid-cols-3">
                    <div className="space-y-6 md:col-span-2">
                        <div className="space-y-3">
                            <div className="flex items-center gap-2">
                                <Badge variant="secondary">
                                    {event.category}
                                </Badge>
                                <Badge
                                    variant="outline"
                                    className={
                                        isFull
                                            ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-400'
                                            : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-400'
                                    }
                                >
                                    {isFull
                                        ? 'Event Full'
                                        : `${event.available_seats} Seats Remaining`}
                                </Badge>
                            </div>

                            <h1 className="text-3xl font-extrabold tracking-tight">
                                {event.title}
                            </h1>
                        </div>

                        <Card className="shadow-sm">
                            <CardContent className="space-y-4 p-6">
                                <h3 className="text-sm font-semibold tracking-wider text-muted-foreground uppercase">
                                    Event Overview & Details
                                </h3>
                                <p className="text-sm leading-relaxed whitespace-pre-line text-foreground">
                                    {event.description}
                                </p>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Sidebar Card */}
                    <div className="space-y-4">
                        <Card className="border-2 border-primary/20 shadow-sm">
                            <CardContent className="space-y-5 p-6">
                                <h3 className="border-b pb-3 text-base font-bold">
                                    Registration Pass
                                </h3>

                                <div className="space-y-3 text-xs">
                                    <div className="flex items-start gap-2.5">
                                        <Clock className="mt-0.5 h-4 w-4 text-primary" />
                                        <div>
                                            <span className="block font-semibold text-foreground">
                                                Start Time
                                            </span>
                                            <span className="text-muted-foreground">
                                                {new Date(
                                                    event.event_date,
                                                ).toLocaleString()}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-start gap-2.5">
                                        <MapPin className="mt-0.5 h-4 w-4 text-primary" />
                                        <div>
                                            <span className="block font-semibold text-foreground">
                                                Location
                                            </span>
                                            <span className="text-muted-foreground">
                                                {event.location}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-start gap-2.5">
                                        <Users className="mt-0.5 h-4 w-4 text-primary" />
                                        <div>
                                            <span className="block font-semibold text-foreground">
                                                Capacity
                                            </span>
                                            <span className="text-muted-foreground">
                                                {event.registered_count} /{' '}
                                                {event.capacity} Participants
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-3 border-t pt-3">
                                    {event.is_registered ? (
                                        <>
                                            <div className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-center text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                                                <div className="flex items-center justify-center gap-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                                                    <CheckCircle2 className="h-4 w-4" />
                                                    Confirmed Pass
                                                </div>
                                                {registration?.ticket_code && (
                                                    <div className="rounded border border-emerald-500/20 bg-background/80 px-2.5 py-1.5">
                                                        <span className="block text-[10px] font-bold text-muted-foreground uppercase">
                                                            Ticket Code
                                                        </span>
                                                        <span className="font-mono text-xs font-bold text-foreground">
                                                            {
                                                                registration.ticket_code
                                                            }
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                            <Button
                                                variant="outline"
                                                className="w-full text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/50"
                                                onClick={handleCancel}
                                            >
                                                Cancel Registration
                                            </Button>
                                        </>
                                    ) : (
                                        <Button
                                            className="w-full"
                                            size="lg"
                                            disabled={isFull}
                                            onClick={handleRegister}
                                        >
                                            {isFull
                                                ? 'Event Full'
                                                : 'Register for Event'}
                                        </Button>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </>
    );
}

ShowEvent.layout = (props: Props) => ({
    breadcrumbs: [
        { title: 'Browse Events', href: '/participant/events' },
        {
            title: props.event.title,
            href: `/participant/events/${props.event.id}`,
        },
    ],
});
