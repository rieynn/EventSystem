import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Plus, ShieldCheck } from 'lucide-react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { BreadcrumbItem } from '@/types';

type PermissionItem = {
    id: number;
    name: string;
    guard_name: string;
};

type Props = {
    permissions: PermissionItem[];
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin Dashboard', href: '/admin/dashboard' },
    { title: 'Role Management', href: '/admin/roles' },
    { title: 'Create Role', href: '/admin/roles/create' },
];

export default function CreateRole({ permissions }: Props) {
    const form = useForm({
        name: '',
        permissions: [] as string[],
    });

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
        form.post('/admin/roles');
    };

    return (
        <>
            <Head title="Create Role" />

            <div className="mx-auto max-w-3xl flex-1 space-y-6 p-4 md:p-6">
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
                                <ShieldCheck className="h-6 w-6 text-primary" />{' '}
                                Create Role
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                Define a new role title and assign initial
                                permission privileges.
                            </p>
                        </div>
                    </div>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base font-semibold">
                            Role Specification
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="role-name">Role Name</Label>
                                <Input
                                    id="role-name"
                                    required
                                    placeholder="e.g. event-manager, auditor, coordinator"
                                    value={form.data.name}
                                    onChange={(e) =>
                                        form.setData('name', e.target.value)
                                    }
                                />
                                <InputError message={form.errors.name} />
                            </div>

                            <div className="space-y-3 border-t pt-4">
                                <div className="flex items-center justify-between">
                                    <Label className="text-sm font-semibold">
                                        Assign Capabilities (
                                        {form.data.permissions.length} of{' '}
                                        {permissions.length} selected)
                                    </Label>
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

                                <div className="grid gap-2 rounded-lg border bg-muted/20 p-4 sm:grid-cols-2">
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
                                                    togglePermission(perm.name)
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
                            </div>

                            <div className="flex items-center justify-end gap-3 border-t pt-4">
                                <Button asChild variant="outline">
                                    <Link href="/admin/roles">Cancel</Link>
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={form.processing}
                                >
                                    <Plus className="mr-2 h-4 w-4" /> Save &amp;
                                    Create Role
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

CreateRole.layout = {
    breadcrumbs,
};
