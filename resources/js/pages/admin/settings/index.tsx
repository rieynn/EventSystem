import { useForm } from '@inertiajs/react';
import { Head } from '@inertiajs/react';
import { Save, Settings2, Sliders } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type { BreadcrumbItem } from '@/types';

type SettingsData = {
    app_name: string;
    support_email: string;
    allow_registrations: string;
    max_tickets_per_user: string;
    default_event_capacity: string;
    notification_email?: string;
};

type Props = {
    settings: SettingsData;
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin Dashboard', href: '/admin/dashboard' },
    { title: 'System Settings', href: '/admin/settings' },
];

export default function SettingsIndex({ settings }: Props) {
    const { data, setData, put, processing, errors, recentlySuccessful } =
        useForm({
            app_name: settings.app_name || 'EventSphere',
            support_email: settings.support_email || 'support@eventsphere.com',
            allow_registrations: settings.allow_registrations || '1',
            max_tickets_per_user: settings.max_tickets_per_user || '5',
            default_event_capacity: settings.default_event_capacity || '100',
            notification_email:
                settings.notification_email || 'notifications@eventsphere.com',
        });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        put('/admin/settings', {
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title="System Settings" />

            <div className="max-w-4xl flex-1 space-y-6 p-4 md:p-6">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">
                        System Configuration
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Manage global platform behavior, registration policies,
                        and default thresholds.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <Card>
                        <CardHeader>
                            <div className="flex items-center gap-2">
                                <Settings2 className="h-5 w-5 text-primary" />
                                <CardTitle className="text-lg">
                                    General Settings
                                </CardTitle>
                            </div>
                            <CardDescription>
                                Basic details and contact addresses for the
                                platform.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-2">
                                <Label htmlFor="app_name">
                                    Application Name
                                </Label>
                                <Input
                                    id="app_name"
                                    value={data.app_name}
                                    onChange={(e) =>
                                        setData('app_name', e.target.value)
                                    }
                                    placeholder="EventSphere"
                                />
                                {errors.app_name && (
                                    <p className="text-sm text-destructive">
                                        {errors.app_name}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="support_email">
                                        Support Email
                                    </Label>
                                    <Input
                                        id="support_email"
                                        type="email"
                                        value={data.support_email}
                                        onChange={(e) =>
                                            setData(
                                                'support_email',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="support@eventsphere.com"
                                    />
                                    {errors.support_email && (
                                        <p className="text-sm text-destructive">
                                            {errors.support_email}
                                        </p>
                                    )}
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="notification_email">
                                        System Notification Email
                                    </Label>
                                    <Input
                                        id="notification_email"
                                        type="email"
                                        value={data.notification_email}
                                        onChange={(e) =>
                                            setData(
                                                'notification_email',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="notifications@eventsphere.com"
                                    />
                                    {errors.notification_email && (
                                        <p className="text-sm text-destructive">
                                            {errors.notification_email}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <div className="flex items-center gap-2">
                                <Sliders className="h-5 w-5 text-primary" />
                                <CardTitle className="text-lg">
                                    Registration & Capacity Limits
                                </CardTitle>
                            </div>
                            <CardDescription>
                                Control how participants register and default
                                seat capacity rules.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-2">
                                <Label htmlFor="allow_registrations">
                                    Event Registrations Status
                                </Label>
                                <Select
                                    value={data.allow_registrations}
                                    onValueChange={(val) =>
                                        setData('allow_registrations', val)
                                    }
                                >
                                    <SelectTrigger id="allow_registrations">
                                        <SelectValue placeholder="Select registration policy" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="1">
                                            Enabled (Participants can freely
                                            register for open events)
                                        </SelectItem>
                                        <SelectItem value="0">
                                            Suspended (Temporarily halt new
                                            registrations platform-wide)
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                                {errors.allow_registrations && (
                                    <p className="text-sm text-destructive">
                                        {errors.allow_registrations}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="max_tickets_per_user">
                                        Max Registrations Per Participant
                                    </Label>
                                    <Input
                                        id="max_tickets_per_user"
                                        type="number"
                                        min={1}
                                        max={50}
                                        value={data.max_tickets_per_user}
                                        onChange={(e) =>
                                            setData(
                                                'max_tickets_per_user',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    {errors.max_tickets_per_user && (
                                        <p className="text-sm text-destructive">
                                            {errors.max_tickets_per_user}
                                        </p>
                                    )}
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="default_event_capacity">
                                        Default Event Capacity
                                    </Label>
                                    <Input
                                        id="default_event_capacity"
                                        type="number"
                                        min={1}
                                        max={10000}
                                        value={data.default_event_capacity}
                                        onChange={(e) =>
                                            setData(
                                                'default_event_capacity',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    {errors.default_event_capacity && (
                                        <p className="text-sm text-destructive">
                                            {errors.default_event_capacity}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="flex items-center justify-between">
                        {recentlySuccessful ? (
                            <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                                Settings saved successfully.
                            </p>
                        ) : (
                            <span />
                        )}

                        <Button
                            type="submit"
                            disabled={processing}
                            className="min-w-32"
                        >
                            <Save className="mr-2 h-4 w-4" />
                            {processing ? 'Saving...' : 'Save Settings'}
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}

SettingsIndex.layout = {
    breadcrumbs,
};
