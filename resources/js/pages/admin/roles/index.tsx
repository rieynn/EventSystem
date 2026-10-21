import { useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    CheckCircle2,
    CheckSquare,
    Edit2,
    Lock,
    Plus,
    Search,
    Shield,
    ShieldAlert,
    ShieldCheck,
    Square,
    Trash2,
    UserCheck,
    Users,
    X,
} from 'lucide-react';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin Dashboard', href: '/admin/dashboard' },
    { title: 'Role Management', href: '/admin/roles' },
];

const PROTECTED_ROLES = ['super-admin', 'admin', 'participant'];

function getRoleIcon(name: string) {
    switch (name) {
        case 'super-admin':
            return <ShieldAlert className="mr-1.5 h-4 w-4 text-rose-500" />;
        case 'admin':
            return <ShieldCheck className="mr-1.5 h-4 w-4 text-blue-500" />;
        case 'participant':
            return <UserCheck className="mr-1.5 h-4 w-4 text-emerald-500" />;
        default:
            return <Shield className="mr-1.5 h-4 w-4 text-purple-500" />;
    }
}

export default function RolesIndex({ roles, permissions }: Props) {
    const { flash } = usePage<SharedData>().props;
    const [search, setSearch] = useState('');

    // Modal state
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<RoleItem | null>(null);
    const [permissionsRole, setPermissionsRole] = useState<RoleItem | null>(
        null,
    );
    const [deletingRole, setDeletingRole] = useState<RoleItem | null>(null);

    // Form for Add Role
    const addForm = useForm({
        name: '',
        permissions: [] as string[],
    });

    // Form for Edit Role Name
    const editForm = useForm({
        name: '',
    });

    // Form for Assign Permissions
    const permissionsForm = useForm({
        permissions: [] as string[],
    });

    const filteredRoles = roles.filter((role) =>
        role.name.toLowerCase().includes(search.toLowerCase()),
    );

    const isProtectedRole = (name: string) => PROTECTED_ROLES.includes(name);

    // Handlers
    const handleAddRole = (e: React.FormEvent) => {
        e.preventDefault();
        addForm.post('/admin/roles', {
            onSuccess: () => {
                setIsAddOpen(false);
                addForm.reset();
            },
        });
    };

    const openEditModal = (role: RoleItem) => {
        setEditingRole(role);
        editForm.setData('name', role.name);
    };

    const handleUpdateRole = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingRole) return;
        editForm.put(`/admin/roles/${editingRole.name}`, {
            onSuccess: () => {
                setEditingRole(null);
                editForm.reset();
            },
        });
    };

    const openPermissionsModal = (role: RoleItem) => {
        setPermissionsRole(role);
        permissionsForm.setData(
            'permissions',
            role.permissions.map((p) => p.name),
        );
    };

    const handleAssignPermissions = (e: React.FormEvent) => {
        e.preventDefault();
        if (!permissionsRole) return;
        permissionsForm.put(
            `/admin/roles/${permissionsRole.name}/permissions`,
            {
                onSuccess: () => {
                    setPermissionsRole(null);
                    permissionsForm.reset();
                },
            },
        );
    };

    const handleDeleteRole = () => {
        if (!deletingRole) return;
        router.delete(`/admin/roles/${deletingRole.name}`, {
            onSuccess: () => setDeletingRole(null),
        });
    };

    const togglePermissionInAdd = (permName: string) => {
        const current = addForm.data.permissions;
        if (current.includes(permName)) {
            addForm.setData(
                'permissions',
                current.filter((p) => p !== permName),
            );
        } else {
            addForm.setData('permissions', [...current, permName]);
        }
    };

    const togglePermissionInAssign = (permName: string) => {
        const current = permissionsForm.data.permissions;
        if (current.includes(permName)) {
            permissionsForm.setData(
                'permissions',
                current.filter((p) => p !== permName),
            );
        } else {
            permissionsForm.setData('permissions', [...current, permName]);
        }
    };

    return (
        <>
            <Head title="Role Management" />

            <div className="flex-1 space-y-6 p-4 md:p-6">
                {/* Flash Success Message */}
                {flash?.success && (
                    <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/15 p-4 text-emerald-700 shadow-sm dark:text-emerald-300">
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-sm font-medium">
                            {flash.success}
                        </span>
                    </div>
                )}

                {/* Flash Error Message */}
                {flash?.error && (
                    <div className="flex items-center gap-3 rounded-xl border border-rose-500/30 bg-rose-500/15 p-4 text-rose-700 shadow-sm dark:text-rose-300">
                        <X className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                        <span className="text-sm font-medium">
                            {flash.error}
                        </span>
                    </div>
                )}

                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <Shield className="h-7 w-7 text-primary" />
                            <h1 className="text-2xl font-bold tracking-tight">
                                Role Management
                            </h1>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Configure application roles, user access levels, and
                            granular permissions.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button asChild variant="outline" size="sm">
                            <Link href="/admin/roles/permissions">
                                <Lock className="mr-2 h-4 w-4 text-primary" />{' '}
                                Assign Permissions
                            </Link>
                        </Button>
                        <Button onClick={() => setIsAddOpen(true)} size="sm">
                            <Plus className="mr-2 h-4 w-4" /> Create Role
                        </Button>
                    </div>
                </div>

                {/* Overview Cards */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card className="border-l-4 border-l-blue-500 shadow-sm">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Total Roles
                            </CardTitle>
                            <Shield className="h-4 w-4 text-blue-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {roles.length}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Defined application roles
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-l-4 border-l-rose-500 shadow-sm">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Protected System Roles
                            </CardTitle>
                            <ShieldAlert className="h-4 w-4 text-rose-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {
                                    roles.filter((r) => isProtectedRole(r.name))
                                        .length
                                }
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Super Admin, Admin &amp; Participant
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-l-4 border-l-purple-500 shadow-sm">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Custom Roles
                            </CardTitle>
                            <ShieldCheck className="h-4 w-4 text-purple-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {
                                    roles.filter(
                                        (r) => !isProtectedRole(r.name),
                                    ).length
                                }
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                User-created access roles
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-l-4 border-l-emerald-500 shadow-sm">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                System Permissions
                            </CardTitle>
                            <Lock className="h-4 w-4 text-emerald-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {permissions.length}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Granular access capability rights
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Search Bar */}
                <Card>
                    <CardContent className="pt-5 pb-5">
                        <div className="relative flex-1">
                            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Search role name..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-9"
                            />
                        </div>
                    </CardContent>
                </Card>

                {/* Roles Table */}
                <Card>
                    <CardHeader className="border-b pb-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Shield className="h-4 w-4 text-muted-foreground" />
                                <CardTitle className="text-base font-semibold">
                                    Configured System Roles (
                                    {filteredRoles.length})
                                </CardTitle>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b bg-muted/50 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                    <tr>
                                        <th className="px-4 py-3">Role Name</th>
                                        <th className="px-4 py-3">
                                            Assigned Users
                                        </th>
                                        <th className="px-4 py-3">
                                            Permissions
                                        </th>
                                        <th className="px-4 py-3 text-center">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {filteredRoles.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={4}
                                                className="px-4 py-10 text-center text-muted-foreground"
                                            >
                                                No roles found matching your
                                                search.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredRoles.map((role) => {
                                            const isProtected = isProtectedRole(
                                                role.name,
                                            );
                                            const permCount =
                                                role.permissions?.length ?? 0;

                                            return (
                                                <tr
                                                    key={role.id}
                                                    className="transition-colors hover:bg-muted/30"
                                                >
                                                    {/* ROLE NAME */}
                                                    <td className="px-4 py-3 font-medium">
                                                        <div className="flex items-center gap-2">
                                                            {getRoleIcon(
                                                                role.name,
                                                            )}
                                                            <span className="font-semibold text-foreground capitalize">
                                                                {role.name}
                                                            </span>
                                                            {isProtected && (
                                                                <Badge
                                                                    variant="outline"
                                                                    className="border-amber-500/30 text-[10px] font-bold tracking-wider text-amber-600 uppercase dark:text-amber-400"
                                                                >
                                                                    System
                                                                    Default
                                                                </Badge>
                                                            )}
                                                        </div>
                                                    </td>

                                                    {/* ASSIGNED USERS COUNT */}
                                                    <td className="px-4 py-3">
                                                        <Badge
                                                            variant="secondary"
                                                            className="gap-1 font-normal"
                                                        >
                                                            <Users className="h-3 w-3 text-muted-foreground" />
                                                            {role.users_count ??
                                                                0}{' '}
                                                            user(s)
                                                        </Badge>
                                                    </td>

                                                    {/* PERMISSIONS */}
                                                    <td className="px-4 py-3">
                                                        {role.name ===
                                                        'super-admin' ? (
                                                            <Badge
                                                                variant="destructive"
                                                                className="text-xs font-semibold"
                                                            >
                                                                Full
                                                                Administrative
                                                                Access (All
                                                                Permissions)
                                                            </Badge>
                                                        ) : permCount === 0 ? (
                                                            <span className="text-xs text-muted-foreground italic">
                                                                No permissions
                                                                assigned
                                                            </span>
                                                        ) : (
                                                            <div className="flex flex-wrap gap-1">
                                                                {role.permissions
                                                                    .slice(0, 4)
                                                                    .map(
                                                                        (p) => (
                                                                            <Badge
                                                                                key={
                                                                                    p.id
                                                                                }
                                                                                variant="outline"
                                                                                className="bg-muted/40 font-mono text-[11px]"
                                                                            >
                                                                                {
                                                                                    p.name
                                                                                }
                                                                            </Badge>
                                                                        ),
                                                                    )}
                                                                {permCount >
                                                                    4 && (
                                                                    <Badge
                                                                        variant="secondary"
                                                                        className="cursor-pointer text-[11px] hover:bg-secondary/80"
                                                                        onClick={() =>
                                                                            openPermissionsModal(
                                                                                role,
                                                                            )
                                                                        }
                                                                    >
                                                                        +
                                                                        {permCount -
                                                                            4}{' '}
                                                                        more
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                        )}
                                                    </td>

                                                    {/* ACTIONS */}
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center justify-center gap-1">
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="h-8 px-2 text-xs text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950"
                                                                onClick={() =>
                                                                    openPermissionsModal(
                                                                        role,
                                                                    )
                                                                }
                                                            >
                                                                <Lock className="mr-1 h-3.5 w-3.5" />
                                                                Permissions
                                                            </Button>

                                                            {!isProtected && (
                                                                <>
                                                                    <Button
                                                                        variant="ghost"
                                                                        size="sm"
                                                                        className="h-8 px-2 text-xs text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950"
                                                                        onClick={() =>
                                                                            openEditModal(
                                                                                role,
                                                                            )
                                                                        }
                                                                    >
                                                                        <Edit2 className="mr-1 h-3.5 w-3.5" />
                                                                        Edit
                                                                    </Button>

                                                                    <Button
                                                                        variant="ghost"
                                                                        size="sm"
                                                                        className="h-8 px-2 text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950"
                                                                        onClick={() =>
                                                                            setDeletingRole(
                                                                                role,
                                                                            )
                                                                        }
                                                                    >
                                                                        <Trash2 className="mr-1 h-3.5 w-3.5" />
                                                                        Remove
                                                                    </Button>
                                                                </>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* ── CREATE ROLE DIALOG ── */}
            <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Create New Role</DialogTitle>
                        <DialogDescription>
                            Define a new system role and assign initial
                            permissions.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleAddRole} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="create-role-name">Role Name</Label>
                            <Input
                                id="create-role-name"
                                required
                                placeholder="e.g. event-organizer, auditor"
                                value={addForm.data.name}
                                onChange={(e) =>
                                    addForm.setData('name', e.target.value)
                                }
                            />
                            <InputError message={addForm.errors.name} />
                        </div>

                        <div className="space-y-2">
                            <Label>Assign Permissions</Label>
                            <div className="max-h-56 space-y-2 overflow-y-auto rounded-lg border bg-muted/20 p-3">
                                {permissions.map((perm) => {
                                    const checked =
                                        addForm.data.permissions.includes(
                                            perm.name,
                                        );
                                    return (
                                        <div
                                            key={perm.id}
                                            className="flex cursor-pointer items-center space-x-2 rounded p-1.5 text-sm hover:bg-muted/40"
                                            onClick={() =>
                                                togglePermissionInAdd(perm.name)
                                            }
                                        >
                                            <Checkbox
                                                checked={checked}
                                                onCheckedChange={() =>
                                                    togglePermissionInAdd(
                                                        perm.name,
                                                    )
                                                }
                                            />
                                            <span className="font-mono text-xs">
                                                {perm.name}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <DialogFooter className="mt-4">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    setIsAddOpen(false);
                                    addForm.reset();
                                }}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={addForm.processing}>
                                <Plus className="mr-2 h-4 w-4" /> Create Role
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* ── EDIT ROLE DIALOG ── */}
            <Dialog
                open={!!editingRole}
                onOpenChange={(open) => !open && setEditingRole(null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit Role Name</DialogTitle>
                        <DialogDescription>
                            Update title for custom role{' '}
                            <span className="font-semibold text-foreground">
                                {editingRole?.name}
                            </span>
                            .
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleUpdateRole} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="edit-role-name">Role Name</Label>
                            <Input
                                id="edit-role-name"
                                required
                                value={editForm.data.name}
                                onChange={(e) =>
                                    editForm.setData('name', e.target.value)
                                }
                            />
                            <InputError message={editForm.errors.name} />
                        </div>

                        <DialogFooter className="mt-4">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setEditingRole(null)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={editForm.processing}
                            >
                                Save Role Name
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* ── ASSIGN PERMISSIONS DIALOG ── */}
            <Dialog
                open={!!permissionsRole}
                onOpenChange={(open) => !open && setPermissionsRole(null)}
            >
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Assign Permissions</DialogTitle>
                        <DialogDescription>
                            Toggle permission capabilities for role{' '}
                            <span className="font-semibold text-foreground capitalize">
                                {permissionsRole?.name}
                            </span>
                            .
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={handleAssignPermissions}
                        className="space-y-4"
                    >
                        <div className="flex items-center justify-between py-1">
                            <span className="text-xs font-semibold text-muted-foreground uppercase">
                                Available Capabilities (
                                {permissionsForm.data.permissions.length}{' '}
                                selected)
                            </span>
                            <div className="flex gap-2">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 text-xs"
                                    onClick={() =>
                                        permissionsForm.setData(
                                            'permissions',
                                            permissions.map((p) => p.name),
                                        )
                                    }
                                >
                                    Select All
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 text-xs text-muted-foreground"
                                    onClick={() =>
                                        permissionsForm.setData(
                                            'permissions',
                                            [],
                                        )
                                    }
                                >
                                    Clear All
                                </Button>
                            </div>
                        </div>

                        <div className="max-h-64 space-y-2 overflow-y-auto rounded-lg border bg-muted/20 p-3">
                            {permissions.map((perm) => {
                                const checked =
                                    permissionsForm.data.permissions.includes(
                                        perm.name,
                                    );
                                return (
                                    <div
                                        key={perm.id}
                                        className="flex cursor-pointer items-center justify-between rounded-md p-2 hover:bg-muted/40"
                                        onClick={() =>
                                            togglePermissionInAssign(perm.name)
                                        }
                                    >
                                        <div className="flex items-center space-x-2">
                                            <Checkbox
                                                checked={checked}
                                                onCheckedChange={() =>
                                                    togglePermissionInAssign(
                                                        perm.name,
                                                    )
                                                }
                                            />
                                            <span className="font-mono text-xs font-medium">
                                                {perm.name}
                                            </span>
                                        </div>
                                        {checked ? (
                                            <CheckSquare className="h-4 w-4 text-primary" />
                                        ) : (
                                            <Square className="h-4 w-4 text-muted-foreground/40" />
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        <DialogFooter className="mt-4">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setPermissionsRole(null)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={permissionsForm.processing}
                            >
                                Save Permissions
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* ── DELETE CONFIRMATION DIALOG ── */}
            <Dialog
                open={!!deletingRole}
                onOpenChange={(open) => !open && setDeletingRole(null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Remove Custom Role</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to remove role{' '}
                            <span className="font-semibold text-foreground">
                                {deletingRole?.name}
                            </span>
                            ? This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>

                    <DialogFooter className="mt-4">
                        <Button
                            variant="outline"
                            onClick={() => setDeletingRole(null)}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleDeleteRole}
                        >
                            <Trash2 className="mr-2 h-4 w-4" /> Confirm Remove
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

RolesIndex.layout = {
    breadcrumbs,
};
