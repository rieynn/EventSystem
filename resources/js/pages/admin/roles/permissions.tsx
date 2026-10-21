import { useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, Lock, Save, Shield } from 'lucide-react';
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
    selectedRole?: string;
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin Dashboard', href: '/admin/dashboard' },
    { title: 'Role Management', href: '/admin/roles' },
    { title: 'Assign Permissions', href: '/admin/roles/permissions' },
];

export default function RolePermissions({
    roles,
    permissions,
    selectedRole,
}: Props) {
    const { flash } = usePage<SharedData>().props;
    const initialRole =
        roles.find((r) => r.name === selectedRole) || roles[0] || null;

    const [activeRole, setActiveRole] = useState<RoleItem | null>(initialRole);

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

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeRole) return;
        form.put(`/admin/roles/${activeRole.name}/permissions`);
    };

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
                                Manage permission sets assigned to each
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
                                            {role.permissions?.length ?? 0}{' '}
                                            perm(s)
                                        </Badge>
                                    </button>
                                );
                            })}
                        </CardContent>
                    </Card>

                    {/* Permissions Assignment Panel */}
                    <Card className="md:col-span-8">
                        <CardHeader className="border-b pb-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <CardTitle className="flex items-center gap-2 text-lg font-bold capitalize">
                                        Role: {activeRole?.name ?? 'None'}
                                    </CardTitle>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Check capabilities to grant to this
                                        role.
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
                                    <div className="flex items-center justify-between border-b pb-2">
                                        <span className="text-xs font-semibold text-muted-foreground uppercase">
                                            Capabilities (
                                            {form.data.permissions.length} of{' '}
                                            {permissions.length} enabled)
                                        </span>
                                        <div className="flex gap-2">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="h-7 text-xs"
                                                onClick={selectAll}
                                            >
                                                Select All
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="h-7 text-xs text-muted-foreground"
                                                onClick={clearAll}
                                            >
                                                Clear All
                                            </Button>
                                        </div>
                                    </div>

                                    <div className="grid gap-3 rounded-lg border bg-muted/20 p-4 sm:grid-cols-2">
                                        {permissions.map((perm) => {
                                            const checked =
                                                form.data.permissions.includes(
                                                    perm.name,
                                                );
                                            return (
                                                <div
                                                    key={perm.id}
                                                    className="flex cursor-pointer items-center space-x-3 rounded-md p-2 hover:bg-muted/50"
                                                    onClick={() =>
                                                        togglePermission(
                                                            perm.name,
                                                        )
                                                    }
                                                >
                                                    <Checkbox
                                                        checked={checked}
                                                        onCheckedChange={() =>
                                                            togglePermission(
                                                                perm.name,
                                                            )
                                                        }
                                                    />
                                                    <span className="font-mono text-xs font-medium">
                                                        {perm.name}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <div className="flex items-center justify-end gap-3 border-t pt-4">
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
