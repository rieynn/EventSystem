import type { HTMLAttributes } from 'react';

export default function AppLogoIcon({
    className = '',
    ...props
}: HTMLAttributes<HTMLImageElement> & { className?: string }) {
    return (
        <img
            src="/images/eventsphere-logo.jpg"
            alt="EventSphere"
            className={`rounded-md object-cover ${className}`}
            {...props}
        />
    );
}
