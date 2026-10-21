import { router } from '@inertiajs/react';
import { getInitialPageFromDOM } from '@inertiajs/core';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import type { SharedData } from '@/types';

type PageWithErrors = {
    props?: SharedData & { errors?: Record<string, string> };
};

export function useFlashToast(): void {
    const lastFlashRef = useRef<string | null>(null);

    const handleProps = (
        props?: (SharedData & { errors?: Record<string, string> }) | null,
    ) => {
        if (!props) return;
        const flash = props.flash;
        const errors = props.errors;

        // Build a unique fingerprint of the current notifications to prevent duplicate toasts
        const flashFingerprint = JSON.stringify({
            flash: flash ?? null,
            errorKey: errors?.error ?? null,
            statusKey: errors?.status ?? null,
        });

        if (lastFlashRef.current === flashFingerprint) {
            return;
        }

        lastFlashRef.current = flashFingerprint;

        // 1. Structured toast payload
        if (flash?.toast) {
            toast[flash.toast.type](flash.toast.message);
        }

        // 2. Standard Laravel session flash messages
        if (flash?.success) {
            toast.success(flash.success);
        }

        if (flash?.error) {
            toast.error(flash.error);
        }

        if (flash?.info) {
            toast.info(flash.info);
        }

        if (flash?.warning) {
            toast.warning(flash.warning);
        }

        if (flash?.status) {
            toast.info(flash.status);
        }

        // 3. Controller errors returned via back()->withErrors(['error' => '...']) or ('status')
        if (errors?.error) {
            toast.error(errors.error);
        } else if (errors?.status) {
            toast.error(errors.status);
        }
    };

    useEffect(() => {
        // Initial page load from DOM
        if (typeof window !== 'undefined') {
            const initialPage = getInitialPageFromDOM<PageWithErrors>('app');
            if (initialPage?.props) {
                handleProps(initialPage.props);
            }
        }

        // Listen for future navigations
        const removeNavigate = router.on('navigate', (event) => {
            const page = event.detail.page as unknown as PageWithErrors;
            if (page?.props) {
                handleProps(page.props);
            }
        });

        // Also listen for flash events
        const removeFlash = router.on('flash', (event) => {
            const flash = event.detail.flash;
            if (flash) {
                handleProps({ flash } as any);
            }
        });

        return () => {
            removeNavigate();
            removeFlash();
        };
    }, []);
}
