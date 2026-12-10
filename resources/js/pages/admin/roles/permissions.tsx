import { useMemo, useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    BarChart3,
    Calendar,
    CheckCircle2,
    CheckSquare,
    ChevronDown,
    Globe,
    Lock,
    Save,
    Settings,
    Shield,
    Ticket,
    Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import type { BreadcrumbItem, SharedData } from '@/types';

type PermissionItem = {
    id: number;
    name: string;
    guard_name: string;
};

type RoleItem = {
    id: number;
    name: string;
    guard_name: string;
    users_count?: number;
    permissions: PermissionItem[];
};

type Props = {
    roles: RoleItem[];
    permissions: PermissionItem[];
    permissionGroups?: Record<string, string[]>;
    selectedRole?: string;
};

const DEFAULT_CATEGORIES: Record<string, string[]> = {
    'User Management': [
        'view users',
        'create users',
        'edit users',
        'delete users',
        'approve users',
        'suspend users',
    ],
    'Event Management': [
        'view events',
        'create events',
        'edit events',
        'delete events',
        'publish events',
        'manage event categories',
    ],
    'Registration Management': [
        'view registrations',
        'manage registrations',
        'approve registrations',
        'cancel registrations',
        'view own registrations',
    ],
    'Attendance Management': [
        'view attendance',
        'mark attendance',
        'edit attendance',
        'view own attendance',
    ],
    'Participant Access': [
        'view published events',
        'register for events',
        'cancel own registration',
        'view own tickets',
        'manage own profile',
    ],
    'Reports and Monitoring': [
        'view reports',
        'export reports',
        'view activity logs',
        'manage activity logs',
    ],
    'System Administration': [
        'manage roles',
        'manage permissions',
        'manage system settings',
    ],
};

const CATEGORY_ICONS: Record<string, React.ElementType> = {
    'User Management': Users,
    'Event Management': Calendar,
    'Registration Management': Ticket,
    'Attendance Management': CheckSquare,
    'Participant Access': Globe,
    'Reports and Monitoring': BarChart3,
    'System Administration': Settings,
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin Dashboard', href: '/admin/dashboard' },
    { title: 'Role Management', href: '/admin/roles' },
    { title: 'Assign Permissions', href: '/admin/roles/permissions' },
];

export default function RolePermissions({
    roles,
    permissions,
    permissionGroups,
    selectedRole,
}: Props) {
    const { flash } = usePage<SharedData>().props;
    const initialRole =
        roles.find((r) => r.name === selectedRole) || roles[0] || null;

    const [activeRole, setActiveRole] = useState<RoleItem | null>(initialRole);
    const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
        () => new Set(),
    );

    const toggleCategory = (category: string) => {
        setExpandedCategories((prev) => {
            const next = new Set(prev);
            if (next.has(category)) {
                next.delete(category);
            } else {
                next.add(category);
            }
            return next;
        });
    };

    const expandAllCategories = () => {
        setExpandedCategories(new Set(categories.map((c) => c.category)));
    };

    const collapseAllCategories = () => {
        setExpandedCategories(new Set());
    };

    const form = useForm({
        permissions: initialRole
            ? initialRole.permissions.map((p) => p.name)
            : [],
    });

    const selectRole = (role: RoleItem) => {
        setActiveRole(role);
        form.setData(
            'permissions',
            role.permissions.map((p) => p.name),
        );
    };

    const togglePermission = (permName: string) => {
        const current = form.data.permissions;
        if (current.includes(permName)) {
            form.setData(
                'permissions',
                current.filter((p) => p !== permName),
            );
        } else {
            form.setData('permissions', [...current, permName]);
        }
    };

    const selectAll = () => {
        form.setData(
            'permissions',
            permissions.map((p) => p.name),
        );
    };

    const clearAll = () => {
        form.setData('permissions', []);
    };

    const selectCategory = (categoryPermNames: string[]) => {
        const current = new Set(form.data.permissions);
        categoryPermNames.forEach((name) => current.add(name));
        form.setData('permissions', Array.from(current));
    };

    const clearCategory = (categoryPermNames: string[]) => {
        const toRemove = new Set(categoryPermNames);
        form.setData(
            'permissions',
            form.data.permissions.filter((name) => !toRemove.has(name)),
        );
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeRole) return;
        form.put(`/admin/roles/${activeRole.name}/permissions`);
    };

    const categories = useMemo(() => {
        const sourceGroups = permissionGroups || DEFAULT_CATEGORIES;
        const allAvailableNames = new Set(permissions.map((p) => p.name));
        const categorized = new Set<string>();

        const groups: { category: string; perms: PermissionItem[] }[] = [];

        Object.entries(sourceGroups).forEach(([category, permNames]) => {
            const perms = permNames
                .filter((name) => allAvailableNames.has(name))
                .map((name) => permissions.find((p) => p.name === name)!)
                .filter(Boolean);

            if (perms.length > 0) {
                perms.forEach((p) => categorized.add(p.name));
                groups.push({ category, perms });
            }
        });

        const remaining = permissions.filter((p) => !categorized.has(p.name));
        if (remaining.length > 0) {
            groups.push({ category: 'Other Permissions', perms: remaining });
        }

        return groups;
    }, [permissions, permissionGroups]);

    return (
        <>
            <Head title="Assign Permissions" />

            <div className="mx-auto max-w-5xl flex-1 space-y-6 p-4 md:p-6">
                {/* Flash Message */}
                {flash?.success && (
                    <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/15 p-4 text-emerald-700 shadow-sm dark:text-emerald-300">
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-sm font-medium">
                            {flash.success}
                        </span>
                    </div>
                )}
                {flash?.info && (
                    <div className="flex items-center gap-3 rounded-xl border border-blue-500/30 bg-blue-500/15 p-4 text-blue-700 shadow-sm dark:text-blue-300">
                        <Shield className="h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
                        <span className="text-sm font-medium">
                            {flash.info}
                        </span>
                    </div>
                )}

                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Button
                            asChild
                            variant="outline"
                            size="icon"
                            className="h-9 w-9"
                        >
                            <Link href="/admin/roles">
                                <ArrowLeft className="h-4 w-4" />
                            </Link>
                        </Button>
                        <div>
                            <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                                <Lock className="h-6 w-6 text-primary" /> Assign
                                Permissions
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                Manage granular permission sets assigned to each
                                application role.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="grid gap-6 md:grid-cols-12">
                    {/* Role Selector Sidebar */}
                    <Card className="h-fit md:col-span-4">
                        <CardHeader>
                            <CardTitle className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                                Select Role
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-1 p-2">
                            {roles.map((role) => {
                                const isSelected = activeRole?.id === role.id;
                                const permCount = isSelected
                                    ? form.data.permissions.length
                                    : (role.permissions?.length ?? 0);

                                return (
                                    <button
                                        key={role.id}
                                        type="button"
                                        onClick={() => selectRole(role)}
                                        className={`flex w-full items-center justify-between rounded-lg p-3 text-left text-sm font-medium transition-colors ${
                                            isSelected
                                                ? 'bg-primary font-semibold text-primary-foreground shadow-sm'
                                                : 'text-foreground hover:bg-muted/60'
                                        }`}
                                    >
                                        <div className="flex items-center gap-2 truncate">
                                            <Shield className="h-4 w-4 shrink-0" />
                                            <span className="truncate capitalize">
                                                {role.name}
                                            </span>
                                        </div>
                                        <Badge
                                            variant={
                                                isSelected
                                                    ? 'secondary'
                                                    : 'outline'
                                            }
                                            className="shrink-0 text-[10px]"
                                        >
                                            {permCount} perm(s)
                                        </Badge>
                                    </button>
                                );
                            })}
                        </CardContent>
                    </Card>

                    {/* Permissions Assignment Panel */}
                    <Card className="md:col-span-8">
                        <CardHeader className="border-b pb-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <CardTitle className="flex items-center gap-2 text-lg font-bold capitalize">
                                        Role: {activeRole?.name ?? 'None'}
                                        {activeRole && (
                                            <Badge
                                                variant="outline"
                                                className="font-normal text-xs"
                                            >
                                                {form.data.permissions.length}{' '}
                                                assigned
                                            </Badge>
                                        )}
                                    </CardTitle>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Check capabilities to grant to this
                                        role. Changes are applied upon saving.
                                    </p>
                                </div>
                                {activeRole?.name === 'super-admin' && (
                                    <Badge
                                        variant="destructive"
                                        className="text-xs"
                                    >
                                        Super Admin keeps full permissions
                                    </Badge>
                                )}
                            </div>
                        </CardHeader>
                        <CardContent className="pt-6">
                            {activeRole ? (
                                <form
                                    onSubmit={handleSubmit}
                                    className="space-y-6"
                                >
                                    {/* Global Controls */}
                                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 p-3">
                                        <span className="text-xs font-semibold text-muted-foreground uppercase">
                                            Capabilities (
                                            <span className="font-bold text-foreground">
                                                {form.data.permissions.length}
                                            </span>{' '}
                                            of {permissions.length} enabled)
                                        </span>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <div className="flex items-center gap-1 border-r border-border/60 pr-2">
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                                                    onClick={expandAllCategories}
                                                >
                                                    Expand All
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                                                    onClick={collapseAllCategories}
                                                >
                                                    Collapse All
                                                </Button>
                                            </div>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className="h-7 text-xs"
                                                onClick={selectAll}
                                            >
                                                Select All
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className="h-7 text-xs text-muted-foreground"
                                                onClick={clearAll}
                                            >
                                                Clear All
                                            </Button>
                                        </div>
                                    </div>

                                    {/* Collapsible Accordion Sections */}
                                    <div className="space-y-2.5">
                                        {categories.map(
                                            ({ category, perms }) => {
                                                const Icon =
                                                    CATEGORY_ICONS[category] ||
                                                    Shield;
                                                const permNames = perms.map(
                                                    (p) => p.name,
                                                );
                                                const enabledCount =
                                                    perms.filter((p) =>
                                                        form.data.permissions.includes(
                                                            p.name,
                                                        ),
                                                    ).length;
                                                const allEnabled =
                                                    enabledCount ===
                                                    perms.length;
                                                const isOpen =
                                                    expandedCategories.has(
                                                        category,
                                                    );
                                                const categorySlug =
                                                    category
                                                        .toLowerCase()
                                                        .replace(
                                                            /[^a-z0-9]+/g,
                                                            '-',
                                                        );

                                                return (
                                                    <div
                                                        key={category}
                                                        className="overflow-hidden rounded-lg border border-border/50 bg-card/40 transition-colors"
                                                    >
                                                        {/* Category Accordion Header */}
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                toggleCategory(
                                                                    category,
                                                                )
                                                            }
                                                            aria-expanded={
                                                                isOpen
                                                            }
                                                            aria-controls={`category-panel-${categorySlug}`}
                                                            id={`category-header-${categorySlug}`}
                                                            className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/60"
                                                        >
                                                            <div className="flex min-w-0 items-center gap-2.5">
                                                                <Icon className="h-4 w-4 shrink-0 text-primary" />
                                                                <span className="truncate text-xs font-bold tracking-wider text-foreground uppercase">
                                                                    {category}
                                                                </span>
                                                                <Badge
                                                                    variant={
                                                                        enabledCount >
                                                                        0
                                                                            ? 'secondary'
                                                                            : 'outline'
                                                                    }
                                                                    className="shrink-0 text-[11px] font-normal"
                                                                >
                                                                    {
                                                                        enabledCount
                                                                    }{' '}
                                                                    of{' '}
                                                                    {
                                                                        perms.length
                                                                    }{' '}
                                                                    enabled
                                                                </Badge>
                                                            </div>
                                                            <ChevronDown
                                                                className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                                                                    isOpen
                                                                        ? 'rotate-180 text-foreground'
                                                                        : ''
                                                                }`}
                                                            />
                                                        </button>

                                                        {/* Expanded Accordion Body */}
                                                        <div
                                                            id={`category-panel-${categorySlug}`}
                                                            role="region"
                                                            aria-labelledby={`category-header-${categorySlug}`}
                                                            className={`grid transition-[grid-template-rows] duration-200 ease-in-out ${
                                                                isOpen
                                                                    ? 'grid-rows-[1fr]'
                                                                    : 'grid-rows-[0fr]'
                                                            }`}
                                                        >
                                                            <div className="overflow-hidden">
                                                                <div className="space-y-3 border-t border-border/40 bg-muted/10 px-4 py-3">
                                                                    {/* Category Action Bar */}
                                                                    <div className="flex items-center justify-between gap-2">
                                                                        <span className="text-xs text-muted-foreground">
                                                                            {
                                                                                enabledCount
                                                                            }{' '}
                                                                            of{' '}
                                                                            {
                                                                                perms.length
                                                                            }{' '}
                                                                            capabilities
                                                                            selected
                                                                        </span>
                                                                        <div className="flex items-center gap-1.5">
                                                                            <Button
                                                                                type="button"
                                                                                variant="ghost"
                                                                                size="sm"
                                                                                disabled={
                                                                                    allEnabled
                                                                                }
                                                                                className="h-7 px-2 text-xs hover:bg-muted/60"
                                                                                onClick={() =>
                                                                                    selectCategory(
                                                                                        permNames,
                                                                                    )
                                                                                }
                                                                            >
                                                                                Select
                                                                                All
                                                                            </Button>
                                                                            <Button
                                                                                type="button"
                                                                                variant="ghost"
                                                                                size="sm"
                                                                                disabled={
                                                                                    enabledCount ===
                                                                                    0
                                                                                }
                                                                                className="h-7 px-2 text-xs text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                                                                                onClick={() =>
                                                                                    clearCategory(
                                                                                        permNames,
                                                                                    )
                                                                                }
                                                                            >
                                                                                Clear
                                                                            </Button>
                                                                        </div>
                                                                    </div>

                                                                    {/* Checkboxes Grid */}
                                                                    <div className="grid gap-2 sm:grid-cols-2">
                                                                        {perms.map(
                                                                            (
                                                                                perm,
                                                                            ) => {
                                                                                const checked =
                                                                                    form.data.permissions.includes(
                                                                                        perm.name,
                                                                                    );
                                                                                return (
                                                                                    <div
                                                                                        key={
                                                                                            perm.id
                                                                                        }
                                                                                        className={`flex cursor-pointer items-center space-x-3 rounded-lg border p-2.5 transition-colors ${
                                                                                            checked
                                                                                                ? 'border-primary/40 bg-primary/10 text-foreground'
                                                                                                : 'border-border/60 bg-muted/20 hover:bg-muted/50'
                                                                                        }`}
                                                                                        onClick={() =>
                                                                                            togglePermission(
                                                                                                perm.name,
                                                                                            )
                                                                                        }
                                                                                    >
                                                                                        <Checkbox
                                                                                            checked={
                                                                                                checked
                                                                                            }
                                                                                            onCheckedChange={() =>
                                                                                                togglePermission(
                                                                                                    perm.name,
                                                                                                )
                                                                                            }
                                                                                        />
                                                                                        <span className="font-mono text-xs font-medium">
                                                                                            {
                                                                                                perm.name
                                                                                            }
                                                                                        </span>
                                                                                    </div>
                                                                                );
                                                                            },
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            },
                                        )}
                                    </div>

                                    <div className="flex items-center justify-between border-t pt-4">
                                        <div className="text-xs text-muted-foreground">
                                            Role: <strong>{activeRole.name}</strong>{' '}
                                            — {form.data.permissions.length} total
                                            permission(s) selected
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <Button asChild variant="outline">
                                                <Link href="/admin/roles">
                                                    Back to Roles
                                                </Link>
                                            </Button>
                                            <Button
                                                type="submit"
                                                disabled={form.processing}
                                            >
                                                <Save className="mr-2 h-4 w-4" />{' '}
                                                Save Permission Assignment
                                            </Button>
                                        </div>
                                    </div>
                                </form>
                            ) : (
                                <p className="text-sm text-muted-foreground">
                                    Select a role from the left panel.
                                </p>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}

RolePermissions.layout = {
    breadcrumbs,
};
