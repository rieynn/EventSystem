import { useEffect, useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import { Activity, CalendarDays, Ticket, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import admin from '@/routes/admin';
import type { SharedData } from '@/types';

type Trend = 'registrations' | 'attendance';

type AnalyticsEvent = {
    id: number;
    name: string;
};

type EventPerformance = AnalyticsEvent & {
    registrations: number;
    attendees: number;
    attendanceRate: number;
};

type TrendPoint = {
    month: string;
    label: string;
    count: number;
};

export type ParticipantAnalyticsData = {
    filters: {
        startDate: string;
        endDate: string;
        eventId: number | null;
        trend: Trend;
    };
    events: AnalyticsEvent[];
    metrics: {
        totalRegistrations: number;
        uniqueAttendees: number;
        attendanceRecords: number;
        publishedUpcomingEvents: number;
        attendanceRate: number;
    };
    eventPerformance: EventPerformance[];
    trendPoints: TrendPoint[];
};

type Props = {
    analytics: ParticipantAnalyticsData;
};

type AnalyticsPageData = SharedData & {
    errors?: Partial<Record<'start_date' | 'end_date', string>>;
};

function BarChart({ events }: { events: EventPerformance[] }) {
    if (events.length === 0) {
        return (
            <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
                No registrations match these filters.
            </div>
        );
    }

    const width = Math.max(720, events.length * 96);
    const height = 340;
    const left = 48;
    const right = 20;
    const top = 18;
    const bottom = 116;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    const maxValue = Math.max(
        1,
        ...events.flatMap((event) => [event.registrations, event.attendees]),
    );
    const groupWidth = plotWidth / events.length;
    const barWidth = Math.min(24, groupWidth * 0.27);
    const labelStep = Math.max(1, Math.ceil(events.length / 10));

    return (
        <div className="overflow-x-auto">
            <svg
                role="img"
                aria-label="Top events comparing registrations with attendees"
                viewBox={`0 0 ${width} ${height}`}
                className="h-auto w-full min-w-[720px]"
            >
                {[0, 1, 2, 3, 4].map((step) => {
                    const y = top + (plotHeight * step) / 4;
                    const value = Math.round(maxValue * (1 - step / 4));

                    return (
                        <g key={step}>
                            <line
                                x1={left}
                                x2={width - right}
                                y1={y}
                                y2={y}
                                className="stroke-border"
                                strokeDasharray="3 5"
                            />
                            <text
                                x={left - 10}
                                y={y + 4}
                                textAnchor="end"
                                className="fill-muted-foreground"
                                fontSize="11"
                            >
                                {value}
                            </text>
                        </g>
                    );
                })}
                {events.map((event, index) => {
                    const center = left + groupWidth * (index + 0.5);
                    const registrationHeight =
                        (event.registrations / maxValue) * plotHeight;
                    const attendeeHeight =
                        (event.attendees / maxValue) * plotHeight;
                    const label =
                        event.name.length > 22
                            ? `${event.name.slice(0, 19)}...`
                            : event.name;
                    const labelX = center - 2;
                    const labelY = height - bottom + 18;

                    return (
                        <g key={event.id}>
                            <rect
                                x={center - barWidth - 3}
                                y={top + plotHeight - registrationHeight}
                                width={barWidth}
                                height={registrationHeight}
                                rx="3"
                                className="fill-blue-500"
                            >
                                <title>
                                    {`${event.name} — Registrations: ${event.registrations}`}
                                </title>
                            </rect>
                            <rect
                                x={center + 3}
                                y={top + plotHeight - attendeeHeight}
                                width={barWidth}
                                height={attendeeHeight}
                                rx="3"
                                className="fill-violet-500"
                            >
                                <title>
                                    {`${event.name} — Attendees: ${event.attendees}`}
                                </title>
                            </rect>
                            {index % labelStep === 0 && (
                                <text
                                    x={labelX}
                                    y={labelY}
                                    transform={`rotate(-42 ${labelX} ${labelY})`}
                                    textAnchor="end"
                                    className="fill-muted-foreground"
                                    fontSize="11"
                                >
                                    <title>{event.name}</title>
                                    {label}
                                </text>
                            )}
                        </g>
                    );
                })}
            </svg>
        </div>
    );
}

function TrendChart({ points, trend }: { points: TrendPoint[]; trend: Trend }) {
    if (points.length === 0) {
        return (
            <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
                No trend data is available for this period.
            </div>
        );
    }

    const width = Math.max(720, points.length * 64);
    const height = 280;
    const left = 48;
    const right = 22;
    const top = 18;
    const bottom = 48;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    const maxValue = Math.max(1, ...points.map((point) => point.count));
    const coordinates = points.map((point, index) => ({
        ...point,
        x:
            points.length === 1
                ? left + plotWidth / 2
                : left + (plotWidth * index) / (points.length - 1),
        y: top + plotHeight - (point.count / maxValue) * plotHeight,
    }));
    const labelStep = Math.max(1, Math.ceil(points.length / 8));
    const colorClass =
        trend === 'attendance' ? 'stroke-violet-500' : 'stroke-blue-500';

    return (
        <div className="overflow-x-auto">
            <svg
                role="img"
                aria-label={
                    trend === 'attendance'
                        ? 'Attended registrations grouped by registration month'
                        : 'Registrations grouped by registration month'
                }
                viewBox={`0 0 ${width} ${height}`}
                className="h-auto w-full min-w-[720px]"
            >
                {[0, 1, 2, 3, 4].map((step) => {
                    const y = top + (plotHeight * step) / 4;
                    const value = Math.round(maxValue * (1 - step / 4));

                    return (
                        <g key={step}>
                            <line
                                x1={left}
                                x2={width - right}
                                y1={y}
                                y2={y}
                                className="stroke-border"
                                strokeDasharray="3 5"
                            />
                            <text
                                x={left - 10}
                                y={y + 4}
                                textAnchor="end"
                                className="fill-muted-foreground"
                                fontSize="11"
                            >
                                {value}
                            </text>
                        </g>
                    );
                })}
                <polyline
                    points={coordinates
                        .map(({ x, y }) => `${x},${y}`)
                        .join(' ')}
                    fill="none"
                    className={`${colorClass} stroke-[3]`}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                {coordinates.map((point, index) => (
                    <g key={point.month}>
                        <circle
                            cx={point.x}
                            cy={point.y}
                            r="4"
                            className={
                                trend === 'attendance'
                                    ? 'fill-violet-500'
                                    : 'fill-blue-500'
                            }
                        >
                            <title>{`${point.label}: ${point.count}`}</title>
                        </circle>
                        {(index % labelStep === 0 ||
                            index === coordinates.length - 1) && (
                            <text
                                x={point.x}
                                y={height - 16}
                                textAnchor="middle"
                                className="fill-muted-foreground"
                                fontSize="11"
                            >
                                {point.label}
                            </text>
                        )}
                    </g>
                ))}
            </svg>
        </div>
    );
}

export function ParticipantAnalytics({ analytics }: Props) {
    const { errors } = usePage<AnalyticsPageData>().props;
    const [startDate, setStartDate] = useState(analytics.filters.startDate);
    const [endDate, setEndDate] = useState(analytics.filters.endDate);
    const [eventId, setEventId] = useState(
        analytics.filters.eventId?.toString() ?? '',
    );

    useEffect(() => {
        setStartDate(analytics.filters.startDate);
        setEndDate(analytics.filters.endDate);
        setEventId(analytics.filters.eventId?.toString() ?? '');
    }, [
        analytics.filters.startDate,
        analytics.filters.endDate,
        analytics.filters.eventId,
    ]);

    function applyFilters(trend = analytics.filters.trend) {
        router.get(
            admin.dashboard.url(),
            {
                start_date: startDate,
                end_date: endDate,
                event_id: eventId || undefined,
                trend,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    }

    const trendLabel =
        analytics.filters.trend === 'attendance'
            ? 'Attended registrations'
            : 'Registrations';

    return (
        <section className="space-y-4">
            <Card>
                <CardContent className="pt-6">
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            applyFilters();
                        }}
                        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.5fr_auto]"
                    >
                        <label className="space-y-2 text-sm font-medium">
                            From
                            <Input
                                type="date"
                                value={startDate}
                                max={endDate}
                                aria-invalid={Boolean(errors?.start_date)}
                                onChange={(event) =>
                                    setStartDate(event.target.value)
                                }
                            />
                            {errors?.start_date && (
                                <span className="block text-xs text-destructive">
                                    {errors.start_date}
                                </span>
                            )}
                        </label>
                        <label className="space-y-2 text-sm font-medium">
                            To
                            <Input
                                type="date"
                                value={endDate}
                                min={startDate}
                                aria-invalid={Boolean(errors?.end_date)}
                                onChange={(event) =>
                                    setEndDate(event.target.value)
                                }
                            />
                            {errors?.end_date && (
                                <span className="block text-xs text-destructive">
                                    {errors.end_date}
                                </span>
                            )}
                        </label>
                        <label className="space-y-2 text-sm font-medium">
                            Event
                            <select
                                value={eventId}
                                onChange={(event) =>
                                    setEventId(event.target.value)
                                }
                                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                            >
                                <option value="">All events</option>
                                {analytics.events.map((event) => (
                                    <option key={event.id} value={event.id}>
                                        {event.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <div className="flex items-end">
                            <Button type="submit" className="w-full">
                                Apply filters
                            </Button>
                        </div>
                    </form>
                    <p className="mt-3 text-xs text-muted-foreground">
                        Choose a period of up to five years. The published
                        upcoming event count follows the event status and date,
                        and is narrowed by the event filter when selected.
                    </p>
                </CardContent>
            </Card>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                    label="Valid registrations"
                    value={analytics.metrics.totalRegistrations}
                    detail="Registration records; cancelled records excluded"
                    icon={<Ticket className="h-4 w-4 text-blue-500" />}
                />
                <MetricCard
                    label="Unique attendees"
                    value={analytics.metrics.uniqueAttendees}
                    detail={`${analytics.metrics.attendanceRecords.toLocaleString()} attended registration records`}
                    icon={<Users className="h-4 w-4 text-violet-500" />}
                />
                <MetricCard
                    label="Published upcoming events"
                    value={analytics.metrics.publishedUpcomingEvents}
                    detail="Published events scheduled today or later"
                    icon={<CalendarDays className="h-4 w-4 text-sky-500" />}
                />
                <MetricCard
                    label="Attendance rate"
                    value={`${analytics.metrics.attendanceRate}%`}
                    detail="Attended records ÷ valid registrations"
                    icon={<Activity className="h-4 w-4 text-emerald-500" />}
                />
            </div>

            <Card>
                <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                        <CardTitle className="text-base">
                            Participation trend
                        </CardTitle>
                        <p className="text-xs text-muted-foreground">
                            {trendLabel} grouped by the month of registration
                            creation.
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button
                            type="button"
                            size="sm"
                            variant={
                                analytics.filters.trend === 'registrations'
                                    ? 'secondary'
                                    : 'outline'
                            }
                            aria-pressed={
                                analytics.filters.trend === 'registrations'
                            }
                            onClick={() => applyFilters('registrations')}
                        >
                            Registrations
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant={
                                analytics.filters.trend === 'attendance'
                                    ? 'secondary'
                                    : 'outline'
                            }
                            aria-pressed={
                                analytics.filters.trend === 'attendance'
                            }
                            onClick={() => applyFilters('attendance')}
                        >
                            Attended
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <TrendChart
                        points={analytics.trendPoints}
                        trend={analytics.filters.trend}
                    />
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="text-base">
                        Registrations and attendees by event
                    </CardTitle>
                    <p className="text-xs text-muted-foreground">
                        Top 10 events by valid registration count. Hover over a
                        bar for exact values.
                    </p>
                    <div className="flex flex-wrap gap-4 pt-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-2">
                            <span className="h-2.5 w-2.5 rounded-sm bg-blue-500" />
                            Valid registrations
                        </span>
                        <span className="flex items-center gap-2">
                            <span className="h-2.5 w-2.5 rounded-sm bg-violet-500" />
                            Attendees
                        </span>
                    </div>
                </CardHeader>
                <CardContent>
                    <BarChart events={analytics.eventPerformance} />
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="text-base">
                        Most popular events
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {analytics.eventPerformance.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            No events have registrations in this period.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[520px] text-left text-sm">
                                <thead className="border-b text-xs text-muted-foreground">
                                    <tr>
                                        <th className="pr-4 pb-3 font-medium">
                                            Event
                                        </th>
                                        <th className="pr-4 pb-3 text-right font-medium">
                                            Registrations
                                        </th>
                                        <th className="pr-4 pb-3 text-right font-medium">
                                            Attendees
                                        </th>
                                        <th className="pb-3 text-right font-medium">
                                            Attendance rate
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {analytics.eventPerformance.map((event) => (
                                        <tr key={event.id}>
                                            <th className="py-3 pr-4 font-medium">
                                                {event.name}
                                            </th>
                                            <td className="py-3 pr-4 text-right tabular-nums">
                                                {event.registrations.toLocaleString()}
                                            </td>
                                            <td className="py-3 pr-4 text-right tabular-nums">
                                                {event.attendees.toLocaleString()}
                                            </td>
                                            <td className="py-3 text-right tabular-nums">
                                                {event.attendanceRate}%
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </CardContent>
            </Card>
        </section>
    );
}

function MetricCard({
    label,
    value,
    detail,
    icon,
}: {
    label: string;
    value: string | number;
    detail: string;
    icon: React.ReactNode;
}) {
    return (
        <Card className="shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                    {label}
                </CardTitle>
                {icon}
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold tabular-nums">
                    {typeof value === 'number' ? value.toLocaleString() : value}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
            </CardContent>
        </Card>
    );
}
