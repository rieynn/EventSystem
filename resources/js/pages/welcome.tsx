import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, BookOpen, Shield } from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { Button } from '@/components/ui/button';
import { dashboard, login, register } from '@/routes';
import { index as participantEvents } from '@/routes/participant/events';
import type { SharedData } from '@/types';

// ─── Static upcoming events data ────────────────────────────────────────────
const upcomingEvents = [
    {
        title: 'Web Development Bootcamp',
        description:
            'Learn modern web development through hands-on activities.',
        icon: BookOpen,
        color: 'text-blue-400',
        bg: 'bg-blue-500/10',
        border: 'border-blue-500/20',
    },
    {
        title: 'Programming Competition',
        description:
            'Challenge your programming skills and compete with others.',
        icon: Shield,
        color: 'text-purple-400',
        bg: 'bg-purple-500/10',
        border: 'border-purple-500/20',
    },
    {
        title: 'Cybersecurity Awareness Seminar',
        description: 'Learn practical ways to stay safe in the digital world.',
        icon: Shield,
        color: 'text-emerald-400',
        bg: 'bg-emerald-500/10',
        border: 'border-emerald-500/20',
    },
];

// ─── Why EventSphere feature data ───────────────────────────────────────────
const features = [
    {
        emoji: '🔎',
        title: 'Discover',
        description:
            'Find upcoming seminars, workshops, competitions, and other IT events.',
        color: 'text-blue-400',
        bg: 'bg-blue-500/10',
        border: 'border-blue-500/20',
    },
    {
        emoji: '🎟',
        title: 'Register',
        description: 'Register for events quickly and easily.',
        color: 'text-purple-400',
        bg: 'bg-purple-500/10',
        border: 'border-purple-500/20',
    },
    {
        emoji: '📅',
        title: 'Stay Updated',
        description:
            'View event details, schedules, locations, and important updates.',
        color: 'text-emerald-400',
        bg: 'bg-emerald-500/10',
        border: 'border-emerald-500/20',
    },
    {
        emoji: '📊',
        title: 'Track Events',
        description: 'Keep track of the events you have joined.',
        color: 'text-amber-400',
        bg: 'bg-amber-500/10',
        border: 'border-amber-500/20',
    },
];

export default function Welcome() {
    const { auth } = usePage<SharedData>().props;

    const eventsHref = auth.user ? participantEvents() : register();

    return (
        <>
            <Head title="EventSphere – Discover. Register. Participate." />

            <div className="min-h-screen bg-transparent text-slate-50 selection:bg-blue-500 selection:text-white">
                {/* ── Navbar ──────────────────────────────────────────────── */}
                <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
                    <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
                        <Link href="/" className="flex items-center gap-2">
                            <AppLogo />
                        </Link>

                        <nav className="flex items-center gap-3">
                            {auth.user ? (
                                <Button
                                    asChild
                                    size="sm"
                                    className="bg-blue-600 font-semibold text-white hover:bg-blue-500"
                                >
                                    <Link href={dashboard()}>
                                        Dashboard &rarr;
                                    </Link>
                                </Button>
                            ) : (
                                <>
                                    <Button
                                        asChild
                                        variant="ghost"
                                        size="sm"
                                        className="text-slate-300 hover:text-white"
                                    >
                                        <Link href={login()}>Log in</Link>
                                    </Button>
                                    <Button
                                        asChild
                                        size="sm"
                                        className="bg-blue-600 font-semibold text-white hover:bg-blue-500"
                                    >
                                        <Link href={register()}>Register</Link>
                                    </Button>
                                </>
                            )}
                        </nav>
                    </div>
                </header>

                {/* ── Hero ────────────────────────────────────────────────── */}
                <section className="relative pt-24 pb-20 md:pt-32 md:pb-28">
                    <div className="mx-auto max-w-4xl space-y-8 px-6 text-center">
                        {/* Tagline pill */}
                        <p className="inline-block rounded-full border border-blue-500/30 bg-blue-500/10 px-5 py-1.5 text-xs font-bold tracking-[0.2em] text-blue-400 uppercase backdrop-blur-md">
                            Discover. Register. Participate.
                        </p>

                        {/* Heading */}
                        <h1 className="bg-gradient-to-br from-white via-slate-100 to-slate-400 bg-clip-text text-4xl leading-tight font-extrabold tracking-tight text-transparent sm:text-6xl lg:text-7xl">
                            Your Platform for IT Events
                        </h1>

                        {/* Sub-heading */}
                        <p className="mx-auto max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg">
                            Your platform for discovering and joining IT events
                            in one place.
                        </p>

                        {/* CTA Buttons */}
                        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                            <Button
                                asChild
                                size="lg"
                                className="bg-blue-600 px-8 font-bold text-white shadow-lg shadow-blue-500/25 transition-all duration-200 hover:scale-105 hover:bg-blue-500"
                            >
                                <Link href={eventsHref}>
                                    Explore Events{' '}
                                    <ArrowRight className="ml-2 h-5 w-5" />
                                </Link>
                            </Button>

                            {!auth.user && (
                                <Button
                                    asChild
                                    variant="outline"
                                    size="lg"
                                    className="border-slate-700 bg-slate-900/50 px-8 font-semibold text-slate-200 transition-all duration-200 hover:scale-105 hover:bg-slate-800"
                                >
                                    <Link href={register()}>Register</Link>
                                </Button>
                            )}
                        </div>
                    </div>
                </section>

                {/* ── Divider ─────────────────────────────────────────────── */}
                <div className="mx-auto max-w-7xl px-6">
                    <div className="border-t border-slate-800/80" />
                </div>

                {/* ── Why EventSphere ─────────────────────────────────────── */}
                <section className="bg-slate-900/40 py-20">
                    <div className="mx-auto max-w-6xl space-y-14 px-6">
                        <div className="space-y-4 text-center">
                            <p className="text-xs font-bold tracking-[0.25em] text-blue-400 uppercase">
                                Why EventSphere?
                            </p>
                            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                                Everything you need to discover,
                                <br className="hidden sm:block" /> join, and
                                track IT events.
                            </h2>
                        </div>

                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                            {features.map((f) => (
                                <div
                                    key={f.title}
                                    className="group space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-slate-700 hover:shadow-2xl"
                                >
                                    <div
                                        className={`flex h-12 w-12 items-center justify-center rounded-xl border text-2xl ${f.bg} ${f.border}`}
                                    >
                                        {f.emoji}
                                    </div>
                                    <h3
                                        className={`text-base font-bold tracking-wider uppercase ${f.color}`}
                                    >
                                        {f.title}
                                    </h3>
                                    <p className="text-sm leading-relaxed text-slate-400">
                                        {f.description}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ── Divider ─────────────────────────────────────────────── */}
                <div className="mx-auto max-w-7xl px-6">
                    <div className="border-t border-slate-800/80" />
                </div>

                {/* ── Upcoming Events ─────────────────────────────────────── */}
                <section className="py-20">
                    <div className="mx-auto max-w-5xl space-y-12 px-6">
                        <div className="space-y-3 text-center">
                            <p className="text-xs font-bold tracking-[0.25em] text-blue-400 uppercase">
                                Upcoming Events
                            </p>
                            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                                Events Happening Soon
                            </h2>
                        </div>

                        <div className="grid gap-6 sm:grid-cols-3">
                            {upcomingEvents.map((ev) => (
                                <div
                                    key={ev.title}
                                    className="group flex flex-col justify-between space-y-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-slate-700 hover:shadow-2xl"
                                >
                                    <div className="space-y-3">
                                        <div
                                            className={`flex h-11 w-11 items-center justify-center rounded-xl border ${ev.bg} ${ev.border}`}
                                        >
                                            <ev.icon
                                                className={`h-5 w-5 ${ev.color}`}
                                            />
                                        </div>
                                        <h3 className="text-base leading-snug font-bold text-white">
                                            {ev.title}
                                        </h3>
                                        <p className="text-sm leading-relaxed text-slate-400">
                                            {ev.description}
                                        </p>
                                    </div>

                                    <Button
                                        asChild
                                        variant="outline"
                                        size="sm"
                                        className="w-full border-slate-700 bg-slate-800/60 font-semibold text-slate-200 transition-colors group-hover:border-blue-500/50 hover:bg-slate-700"
                                    >
                                        <Link href={eventsHref}>
                                            View Event{' '}
                                            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                                        </Link>
                                    </Button>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ── Divider ─────────────────────────────────────────────── */}
                <div className="mx-auto max-w-7xl px-6">
                    <div className="border-t border-slate-800/80" />
                </div>

                {/* ── Final CTA ───────────────────────────────────────────── */}
                <section className="bg-slate-900/40 py-24">
                    <div className="mx-auto max-w-3xl space-y-8 px-6 text-center">
                        <h2 className="text-3xl leading-tight font-extrabold tracking-tight text-white sm:text-5xl">
                            Ready to Join Your
                            <span className="bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
                                {' '}
                                Next Event?
                            </span>
                        </h2>
                        <p className="text-base leading-relaxed text-slate-400 sm:text-lg">
                            Discover opportunities. Learn new skills.
                            <br className="hidden sm:block" />
                            Connect. Participate. Grow.
                        </p>
                        <Button
                            asChild
                            size="lg"
                            className="bg-blue-600 px-10 font-bold text-white shadow-lg shadow-blue-500/25 transition-all duration-200 hover:scale-105 hover:bg-blue-500"
                        >
                            <Link href={eventsHref}>
                                Explore Events{' '}
                                <ArrowRight className="ml-2 h-5 w-5" />
                            </Link>
                        </Button>
                    </div>
                </section>

                {/* ── Divider ─────────────────────────────────────────────── */}
                <div className="mx-auto max-w-7xl px-6">
                    <div className="border-t border-slate-800/80" />
                </div>

                {/* ── Footer ──────────────────────────────────────────────── */}
                <footer className="bg-slate-950 py-8">
                    <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 text-xs text-slate-500 sm:flex-row">
                        <AppLogo />
                        <p>
                            &copy; 2026 EventSphere Management System. All
                            rights reserved.
                        </p>
                    </div>
                </footer>
            </div>
        </>
    );
}
