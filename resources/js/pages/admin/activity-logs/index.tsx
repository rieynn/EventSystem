import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Activity, Clock, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/pagination';
import type { BreadcrumbItem } from '@/types';
import type { PaginatedData } from '@/types/event';

type ActivityLog = {
    id: number;
    action: string;
    description: string;
    user: string;
    created_at: string;
};

type Props = {
    logs: PaginatedData<ActivityLog>;
    filters?: {
        search?: string;
    };
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin Dashboard', href: '/admin/dashboard' },
    { title: 'Activity Logs', href: '/admin/activity-logs' },
];

export default function ActivityLogsIndex({ logs, filters }: Props) {
    const [search, setSearch] = useState(filters?.search || '');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/admin/activity-logs', { search }, { preserveState: true });
    };

    return (
        <>
            <Head title="Activity Logs" />

            <div className="flex-1 space-y-6 p-4 md:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            System Activity Logs
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            View a chronological timeline of administrative
                            actions and audit records.
                        </p>
                    </div>
                </div>

                {/* Search Filter */}
                <Card>
                    <CardContent className="pt-6">
                        <form
                            onSubmit={handleSearch}
                            className="flex flex-col gap-4 sm:flex-row sm:items-center"
                        >
                            <div className="relative flex-1">
                                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    placeholder="Search by action, description, or user..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="pl-9"
                                />
                            </div>
                            <Button type="submit" variant="secondary">
                                Filter Logs
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="border-b bg-muted/50 text-muted-foreground">
                                    <tr>
                                        <th className="h-10 px-4 text-left font-medium">
                                            Timestamp
                                        </th>
                                        <th className="h-10 px-4 text-left font-medium">
                                            User
                                        </th>
                                        <th className="h-10 px-4 text-left font-medium">
                                            Action
                                        </th>
                                        <th className="h-10 px-4 text-left font-medium">
                                            Description
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {logs.data.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={4}
                                                className="h-24 text-center text-muted-foreground"
                                            >
                                                No activity logs found.
                                            </td>
                                        </tr>
                                    ) : (
                                        logs.data.map((log) => (
                                            <tr
                                                key={log.id}
                                                className="transition-colors hover:bg-muted/50"
                                            >
                                                <td className="p-4 align-middle whitespace-nowrap">
                                                    <div className="flex items-center text-muted-foreground">
                                                        <Clock className="mr-2 h-3.5 w-3.5 shrink-0" />
                                                        {new Date(
                                                            log.created_at,
                                                        ).toLocaleString()}
                                                    </div>
                                                </td>
                                                <td className="p-4 align-middle font-medium whitespace-nowrap">
                                                    {log.user}
                                                </td>
                                                <td className="p-4 align-middle whitespace-nowrap">
                                                    <div className="flex items-center">
                                                        <Activity className="mr-2 h-4 w-4 shrink-0 text-primary" />
                                                        <span className="font-medium">
                                                            {log.action}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="p-4 align-middle text-muted-foreground">
                                                    {log.description}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <Pagination
                            pagination={logs}
                            itemName="logs"
                            className="px-4"
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

ActivityLogsIndex.layout = {
    breadcrumbs,
};
