import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';

type Props = {
    className?: string;
};

export function ThemeToggle({ className }: Props) {
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const nextAppearance = resolvedAppearance === 'dark' ? 'light' : 'dark';
    const Icon = resolvedAppearance === 'dark' ? Sun : Moon;
    const label = `Switch to ${nextAppearance} mode`;

    return (
        <Button
            type="button"
            variant="outline"
            size="icon"
            className={cn('shrink-0', className)}
            aria-label={label}
            title={label}
            aria-pressed={resolvedAppearance === 'dark'}
            onClick={() => updateAppearance(nextAppearance)}
        >
            <Icon className="size-4" />
        </Button>
    );
}
