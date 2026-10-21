import type { InertiaLinkProps } from '@inertiajs/react';
import { usePage } from '@inertiajs/react';
import { toUrl } from '@/lib/utils';

export type IsCurrentUrlFn = (
    urlToCheck: NonNullable<InertiaLinkProps['href']>,
    currentUrl?: string,
    startsWith?: boolean,
) => boolean;

export type IsCurrentOrParentUrlFn = (
    urlToCheck: NonNullable<InertiaLinkProps['href']>,
    currentUrl?: string,
) => boolean;

export type WhenCurrentUrlFn = <TIfTrue, TIfFalse = null>(
    urlToCheck: NonNullable<InertiaLinkProps['href']>,
    ifTrue: TIfTrue,
    ifFalse?: TIfFalse,
) => TIfTrue | TIfFalse;

export type UseCurrentUrlReturn = {
    currentUrl: string;
    isCurrentUrl: IsCurrentUrlFn;
    isCurrentOrParentUrl: IsCurrentOrParentUrlFn;
    whenCurrentUrl: WhenCurrentUrlFn;
};

export function useCurrentUrl(): UseCurrentUrlReturn {
    const page = usePage();
    const rawUrl = page.url;

    const baseOrigin =
        typeof window !== 'undefined'
            ? window.location.origin
            : 'http://localhost';
    const pageParsedUrl = new URL(rawUrl, baseOrigin);
    const currentUrlPath = pageParsedUrl.pathname;
    const currentUrlFull = pageParsedUrl.pathname + pageParsedUrl.search;

    const isCurrentUrl: IsCurrentUrlFn = (
        urlToCheck: NonNullable<InertiaLinkProps['href']>,
        currentUrl?: string,
        startsWith: boolean = false,
    ) => {
        const targetRaw = toUrl(urlToCheck);
        if (!targetRaw) return false;

        const targetParsed = new URL(targetRaw, baseOrigin);
        const targetPath = targetParsed.pathname;
        const targetHasQuery = targetParsed.search.length > 0;

        if (targetHasQuery) {
            // Check if current URL contains all query params in target
            if (!currentUrlFull.startsWith(targetPath)) {
                return false;
            }

            const currentParams = pageParsedUrl.searchParams;
            const targetParams = targetParsed.searchParams;
            let allMatch = true;

            targetParams.forEach((value, key) => {
                if (currentParams.get(key) !== value) {
                    allMatch = false;
                }
            });

            return allMatch;
        }

        if (startsWith) {
            return currentUrlPath.startsWith(targetPath);
        }

        // Exact path match or parent path match for nested routes (e.g. /participant/events/1 matches /participant/events)
        if (currentUrlPath === targetPath) {
            return true;
        }

        // Match parent route if current URL has child path segments, except root/dashboard
        if (
            targetPath !== '/' &&
            targetPath !== '/admin/dashboard' &&
            targetPath !== '/participant/dashboard' &&
            currentUrlPath.startsWith(targetPath + '/')
        ) {
            return true;
        }

        return false;
    };

    const isCurrentOrParentUrl: IsCurrentOrParentUrlFn = (
        urlToCheck: NonNullable<InertiaLinkProps['href']>,
        currentUrl?: string,
    ) => {
        return isCurrentUrl(urlToCheck, currentUrl, true);
    };

    const whenCurrentUrl: WhenCurrentUrlFn = <TIfTrue, TIfFalse = null>(
        urlToCheck: NonNullable<InertiaLinkProps['href']>,
        ifTrue: TIfTrue,
        ifFalse: TIfFalse = null as TIfFalse,
    ): TIfTrue | TIfFalse => {
        return isCurrentUrl(urlToCheck) ? ifTrue : ifFalse;
    };

    return {
        currentUrl: currentUrlPath,
        isCurrentUrl,
        isCurrentOrParentUrl,
        whenCurrentUrl,
    };
}
