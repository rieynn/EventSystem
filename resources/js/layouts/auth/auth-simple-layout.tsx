import { Link } from '@inertiajs/react';
import AppLogo from '@/components/app-logo';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="relative flex min-h-svh flex-col items-center justify-center bg-transparent p-6 md:p-10">
            <div className="relative z-10 w-full max-w-md space-y-6">
                <div className="flex flex-col items-center gap-4 text-center">
                    <Link
                        href={home()}
                        className="flex flex-col items-center gap-2 font-medium transition-transform hover:scale-105"
                    >
                        <AppLogo />
                    </Link>

                    <div className="space-y-1.5 pt-2">
                        <h1 className="text-2xl font-bold tracking-tight text-foreground">
                            {title}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {description}
                        </p>
                    </div>
                </div>

                {/* Main Auth Card Container */}
                <div className="rounded-2xl border border-white/10 bg-card/80 p-6 shadow-[0_24px_80px_-28px_rgba(56,85,180,0.5)] backdrop-blur-xl sm:p-8">
                    {children}
                </div>

                <div className="text-center text-xs text-muted-foreground">
                    &copy; 2026 EventSphere &bull; Secure Portal Authorization
                </div>
            </div>
        </div>
    );
}
