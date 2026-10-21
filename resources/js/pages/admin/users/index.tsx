import { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    Activity,
    CheckCircle,
    Download,
    Edit2,
    Eye,
    History,
    Plus,
    Search,
    Shield,
    Trash2,
    UserCheck,
    UserPlus,
    Users,
    UserX,
} from 'lucide-react';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import PasswordInput from '@/components/password-input';
import { Label } from '@/components/ui/label';
import PasswordRequirements from '@/components/password-requirements';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type { BreadcrumbItem, SharedData } from '@/types';
import type { User } from '@/types/auth';
import type { PaginatedData } from '@/types/event';
import { Pagination } from '@/components/pagination';
import {
    approve as approveParticipant,
    reject as rejectParticipant,
} from '@/actions/App/Http/Controllers/Admin/UserController';

type Props = {
    users: PaginatedData<User & { registrations_count?: number }>;
    pendingParticipants: number;
    passwordRules: string;
    filters: {
        search?: string;
        role?: string;
        status?: string;
    };
};

type HistoryLog = {
    id: number;
    action: string;
    description: string;
    actor: string;
    properties?: Record<string, any> | null;
    created_at: string;
    created_at_relative: string;
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin Dashboard', href: '/admin/dashboard' },
    { title: 'User Management', href: '/admin/users' },
];

function getInitials(name: string): string {
    return name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
}

function AvatarCircle({ name, role }: { name: string; role: string }) {
    const colors =
        role === 'super-admin'
            ? 'bg-purple-950/60 text-purple-300 border border-purple-500/40'
            : role === 'admin'
              ? 'bg-blue-950/60 text-blue-300 border border-blue-500/40'
              : 'bg-indigo-950/50 text-indigo-300 border border-indigo-500/30';
    return (
        <span
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold shadow-sm ${colors}`}
        >
            {getInitials(name)}
        </span>
    );
}

export default function UsersIndex({
    users,
    pendingParticipants,
    passwordRules,
    filters,
}: Props) {
    const { auth } = usePage<SharedData>().props;
    const isSuperAdmin =
        auth.roles.includes('super-admin') || auth.user?.role === 'super-admin';
    const currentUserId = auth.user?.id;

    const [search, setSearch] = useState(filters.search || '');
    const [roleFilter, setRoleFilter] = useState(filters.role || 'all');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');

    // Dialog states
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [viewingUser, setViewingUser] = useState<
        (User & { registrations_count?: number }) | null
    >(null);
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [deletingUser, setDeletingUser] = useState<User | null>(null);
    const [reviewingUser, setReviewingUser] = useState<{
        user: User;
        action: 'approve' | 'reject';
    } | null>(null);

    // Account history state
    const [historyUser, setHistoryUser] = useState<User | null>(null);
    const [userHistoryLogs, setUserHistoryLogs] = useState<HistoryLog[]>([]);
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);

    // Form for Add User
    const addForm = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        role: 'participant',
        status: 'active',
    });

    // Form for Edit User (Strictly user-owned passwords: password field removed)
    const editForm = useForm({
        name: '',
        email: '',
        role: 'participant',
        status: 'active',
    });
    const reviewForm = useForm({});

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/users',
            {
                search,
                role: roleFilter === 'all' ? undefined : roleFilter,
                status: statusFilter === 'all' ? undefined : statusFilter,
            },
            { preserveState: true },
        );
    };

    const handleAddUser = (e: React.FormEvent) => {
        e.preventDefault();
        addForm.post('/admin/users', {
            onSuccess: () => {
                setIsAddOpen(false);
                addForm.reset();
            },
        });
    };

    const openEditModal = (user: User) => {
        setEditingUser(user);
        editForm.setData({
            name: user.name,
            email: user.email,
            role: user.role ?? 'participant',
            status: user.status ?? 'active',
        });
    };

    const handleUpdateUser = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingUser) return;

        editForm.put(`/admin/users/${editingUser.id}`, {
            onSuccess: () => {
                setEditingUser(null);
                editForm.reset();
            },
        });
    };

    const handleDeleteUser = () => {
        if (!deletingUser) return;
        router.delete(`/admin/users/${deletingUser.id}`, {
            onSuccess: () => setDeletingUser(null),
        });
    };

    const handleReviewParticipant = () => {
        if (!reviewingUser) return;

        const route =
            reviewingUser.action === 'approve'
                ? approveParticipant.url(reviewingUser.user.id)
                : rejectParticipant.url(reviewingUser.user.id);

        reviewForm.post(route, {
            preserveScroll: true,
            onSuccess: () => setReviewingUser(null),
        });
    };

    const showPendingParticipants = () => {
        setRoleFilter('participant');
        setStatusFilter('pending');
        router.get(
            '/admin/users',
            { role: 'participant', status: 'pending' },
            { preserveState: true },
        );
    };

    const handleToggleStatus = (user: User, newStatus: string) => {
        router.post(
            `/admin/users/${user.id}/status`,
            { status: newStatus },
            { preserveScroll: true },
        );
    };

    const openHistoryModal = async (user: User) => {
        setHistoryUser(user);
        setIsLoadingHistory(true);
        setUserHistoryLogs([]);

        try {
            const res = await fetch(`/admin/users/${user.id}/history`);
            if (res.ok) {
                const data = await res.json();
                setUserHistoryLogs(data.history || []);
            }
        } catch (err) {
            console.error('Failed to load user history:', err);
        } finally {
            setIsLoadingHistory(false);
        }
    };

    return (
        <>
            <Head title="User Management" />

            <div className="flex-1 space-y-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
                            User Management
                            <span className="rounded-full border border-border bg-secondary px-2 py-0.5 text-xs font-normal text-muted-foreground">
                                {users.total} Accounts
                            </span>
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Manage user accounts, roles, access statuses, and
                            account histories.
                        </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                        <Button asChild variant="outline" size="sm">
                            <a href="/admin/reports?export=users" download>
                                <Download className="mr-2 h-4 w-4" />
                                Export CSV
                            </a>
                        </Button>
                        <Button onClick={() => setIsAddOpen(true)} size="sm">
                            <Plus className="mr-2 h-4 w-4" />
                            Add User
                        </Button>
                    </div>
                </div>

                {/* CRUD Overview Cards */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card className="border border-blue-500/20 bg-card/60 shadow-sm backdrop-blur-sm transition-colors hover:border-blue-500/40">
                        <CardHeader className="p-4 pb-2">
                            <CardTitle className="flex items-center gap-2 text-xs font-semibold tracking-wider text-blue-400 uppercase">
                                <UserPlus className="h-3.5 w-3.5" />
                                CREATE USER
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 pt-0 text-xs">
                            <p className="font-semibold text-foreground">
                                Add New Account
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                                Registers account with role & status
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border border-indigo-500/20 bg-card/60 shadow-sm backdrop-blur-sm transition-colors hover:border-indigo-500/40">
                        <CardHeader className="p-4 pb-2">
                            <CardTitle className="flex items-center gap-2 text-xs font-semibold tracking-wider text-indigo-400 uppercase">
                                <Eye className="h-3.5 w-3.5" />
                                VIEW & AUDIT
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 pt-0 text-xs">
                            <p className="font-semibold text-foreground">
                                Inspect Profiles & History
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                                Chronological audit trail per account
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border border-amber-500/20 bg-card/60 shadow-sm backdrop-blur-sm transition-colors hover:border-amber-500/40">
                        <CardHeader className="p-4 pb-2">
                            <CardTitle className="flex items-center gap-2 text-xs font-semibold tracking-wider text-amber-400 uppercase">
                                <Edit2 className="h-3.5 w-3.5" />
                                MODIFY
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 pt-0 text-xs">
                            <p className="font-semibold text-foreground">
                                Update Details & Roles
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                                Strict user-owned password model
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border border-rose-500/20 bg-card/60 shadow-sm backdrop-blur-sm transition-colors hover:border-rose-500/40">
                        <CardHeader className="p-4 pb-2">
                            <CardTitle className="flex items-center gap-2 text-xs font-semibold tracking-wider text-rose-400 uppercase">
                                <Trash2 className="h-3.5 w-3.5" />
                                SAFEGUARDED REMOVAL
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 pt-0 text-xs">
                            <p className="font-semibold text-foreground">
                                Soft Deletion & Protection
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                                Preserves registration & event history
                            </p>
                        </CardContent>
                    </Card>
                </div>

                <Card className="border border-amber-500/30 bg-amber-500/5">
                    <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <p className="font-semibold text-foreground">
                                Pending participant approvals
                            </p>
                            <p className="text-sm text-muted-foreground">
                                {pendingParticipants} registration
                                {pendingParticipants === 1 ? '' : 's'} awaiting
                                review
                            </p>
                        </div>
                        <Button
                            variant="outline"
                            onClick={showPendingParticipants}
                            disabled={pendingParticipants === 0}
                        >
                            Review pending accounts
                        </Button>
                    </CardContent>
                </Card>

                {/* Search & Filter Bar */}
                <Card className="border-border/80 bg-card/70">
                    <CardContent className="pt-4 pb-4">
                        <form
                            onSubmit={handleSearch}
                            className="flex flex-col gap-3 md:flex-row md:items-center"
                        >
                            <div className="relative flex-1">
                                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    placeholder="Search by user name or email..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="bg-background/60 pl-9"
                                />
                            </div>

                            <div className="w-full md:w-44">
                                <Select
                                    value={roleFilter}
                                    onValueChange={(val) => setRoleFilter(val)}
                                >
                                    <SelectTrigger className="bg-background/60">
                                        <SelectValue placeholder="All Roles" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">
                                            All Roles
                                        </SelectItem>
                                        <SelectItem value="super-admin">
                                            Super Admin
                                        </SelectItem>
                                        <SelectItem value="admin">
                                            Admin
                                        </SelectItem>
                                        <SelectItem value="participant">
                                            Participant
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="w-full md:w-44">
                                <Select
                                    value={statusFilter}
                                    onValueChange={(val) =>
                                        setStatusFilter(val)
                                    }
                                >
                                    <SelectTrigger className="bg-background/60">
                                        <SelectValue placeholder="All Status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">
                                            All Status
                                        </SelectItem>
                                        <SelectItem value="active">
                                            Active
                                        </SelectItem>
                                        <SelectItem value="pending">
                                            Pending approval
                                        </SelectItem>
                                        <SelectItem value="rejected">
                                            Rejected
                                        </SelectItem>
                                        <SelectItem value="inactive">
                                            Inactive
                                        </SelectItem>
                                        <SelectItem value="suspended">
                                            Suspended
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <Button
                                type="submit"
                                variant="secondary"
                                className="shrink-0"
                            >
                                Apply Filter
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {/* Users Table */}
                <Card className="overflow-hidden border-border/80 bg-card/70">
                    <CardHeader className="border-b border-border/60 pb-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Users className="h-4 w-4 text-primary" />
                                <CardTitle className="text-base font-semibold">
                                    Registered Accounts ({users.total})
                                </CardTitle>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b border-border/60 bg-muted/40 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    <tr>
                                        <th className="px-4 py-3.5">User</th>
                                        <th className="px-4 py-3.5">Email</th>
                                        <th className="px-4 py-3.5">Role</th>
                                        <th className="px-4 py-3.5">Status</th>
                                        <th className="px-4 py-3.5">
                                            Joined Date
                                        </th>
                                        <th className="px-4 py-3.5 text-center">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border/40">
                                    {users.data.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={6}
                                                className="px-4 py-12 text-center text-muted-foreground"
                                            >
                                                No users found matching your
                                                criteria.
                                            </td>
                                        </tr>
                                    ) : (
                                        users.data.map((user) => {
                                            const isSuperAdminRow =
                                                user.role === 'super-admin';
                                            const isSelf =
                                                user.id === currentUserId;
                                            const canModify =
                                                !isSuperAdminRow ||
                                                isSuperAdmin;

                                            return (
                                                <tr
                                                    key={user.id}
                                                    className="transition-colors hover:bg-muted/20"
                                                >
                                                    {/* USER */}
                                                    <td className="px-4 py-3.5">
                                                        <div className="flex items-center gap-3">
                                                            <AvatarCircle
                                                                name={user.name}
                                                                role={user.role}
                                                            />
                                                            <div>
                                                                <span className="block font-medium text-foreground">
                                                                    {user.name}
                                                                </span>
                                                                {isSelf && (
                                                                    <span className="text-[10px] font-semibold tracking-wide text-primary uppercase">
                                                                        (You)
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>

                                                    {/* EMAIL */}
                                                    <td className="px-4 py-3.5 text-xs text-muted-foreground">
                                                        {user.email}
                                                    </td>

                                                    {/* ROLE */}
                                                    <td className="px-4 py-3.5">
                                                        <Badge
                                                            variant="outline"
                                                            className={
                                                                user.role ===
                                                                'super-admin'
                                                                    ? 'border-purple-500/40 bg-purple-950/40 text-purple-300'
                                                                    : user.role ===
                                                                        'admin'
                                                                      ? 'border-blue-500/40 bg-blue-950/40 text-blue-300'
                                                                      : 'border-border bg-secondary/60 text-secondary-foreground'
                                                            }
                                                        >
                                                            {user.role ===
                                                            'super-admin' ? (
                                                                <Shield className="mr-1 h-3 w-3 text-purple-400" />
                                                            ) : user.role ===
                                                              'admin' ? (
                                                                <Shield className="mr-1 h-3 w-3 text-blue-400" />
                                                            ) : (
                                                                <UserCheck className="mr-1 h-3 w-3 text-muted-foreground" />
                                                            )}
                                                            <span className="capitalize">
                                                                {user.role}
                                                            </span>
                                                        </Badge>
                                                    </td>

                                                    {/* STATUS */}
                                                    <td className="px-4 py-3.5">
                                                        <Badge
                                                            variant="outline"
                                                            className={
                                                                user.status ===
                                                                'active'
                                                                    ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300'
                                                                    : user.status ===
                                                                        'pending'
                                                                      ? 'border-amber-500/40 bg-amber-950/40 text-amber-300'
                                                                      : user.status ===
                                                                          'rejected'
                                                                        ? 'border-rose-500/40 bg-rose-950/40 text-rose-300'
                                                                        : user.status ===
                                                                            'inactive'
                                                                          ? 'border-amber-500/40 bg-amber-950/40 text-amber-300'
                                                                          : 'border-rose-500/40 bg-rose-950/40 text-rose-300'
                                                            }
                                                        >
                                                            <span
                                                                className={`mr-1.5 inline-block h-1.5 w-1.5 rounded-full ${
                                                                    user.status ===
                                                                    'active'
                                                                        ? 'bg-emerald-400'
                                                                        : user.status ===
                                                                            'pending'
                                                                          ? 'bg-amber-400'
                                                                          : user.status ===
                                                                              'rejected'
                                                                            ? 'bg-rose-400'
                                                                            : user.status ===
                                                                                'inactive'
                                                                              ? 'bg-amber-400'
                                                                              : 'bg-rose-400'
                                                                }`}
                                                            />
                                                            <span className="capitalize">
                                                                {user.status}
                                                            </span>
                                                        </Badge>
                                                    </td>

                                                    {/* JOINED DATE */}
                                                    <td className="px-4 py-3.5 text-xs text-muted-foreground">
                                                        {new Date(
                                                            user.created_at,
                                                        ).toLocaleDateString()}
                                                    </td>

                                                    {/* ACTIONS */}
                                                    <td className="px-4 py-3.5">
                                                        <div className="flex items-center justify-center gap-1">
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
                                                                onClick={() =>
                                                                    setViewingUser(
                                                                        user,
                                                                    )
                                                                }
                                                            >
                                                                <Eye className="mr-1 h-3.5 w-3.5" />
                                                                View
                                                            </Button>

                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="h-8 px-2 text-xs text-indigo-400 hover:bg-indigo-950/40 hover:text-indigo-300"
                                                                onClick={() =>
                                                                    openHistoryModal(
                                                                        user,
                                                                    )
                                                                }
                                                            >
                                                                <History className="mr-1 h-3.5 w-3.5" />
                                                                History
                                                            </Button>

                                                            {canModify &&
                                                                user.role ===
                                                                    'participant' &&
                                                                user.status ===
                                                                    'pending' && (
                                                                    <>
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="sm"
                                                                            className="h-8 px-2 text-xs text-emerald-400 hover:bg-emerald-950/40 hover:text-emerald-300"
                                                                            onClick={() =>
                                                                                setReviewingUser(
                                                                                    {
                                                                                        user,
                                                                                        action: 'approve',
                                                                                    },
                                                                                )
                                                                            }
                                                                        >
                                                                            <CheckCircle className="mr-1 h-3.5 w-3.5" />
                                                                            Approve
                                                                        </Button>
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="sm"
                                                                            className="h-8 px-2 text-xs text-rose-400 hover:bg-rose-950/40 hover:text-rose-300"
                                                                            onClick={() =>
                                                                                setReviewingUser(
                                                                                    {
                                                                                        user,
                                                                                        action: 'reject',
                                                                                    },
                                                                                )
                                                                            }
                                                                        >
                                                                            <UserX className="mr-1 h-3.5 w-3.5" />
                                                                            Reject
                                                                        </Button>
                                                                    </>
                                                                )}

                                                            {canModify && (
                                                                <>
                                                                    <Button
                                                                        variant="ghost"
                                                                        size="sm"
                                                                        className="h-8 px-2 text-xs text-amber-400 hover:bg-amber-950/40 hover:text-amber-300"
                                                                        onClick={() =>
                                                                            openEditModal(
                                                                                user,
                                                                            )
                                                                        }
                                                                    >
                                                                        <Edit2 className="mr-1 h-3.5 w-3.5" />
                                                                        Edit
                                                                    </Button>

                                                                    {!isSelf && (
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="sm"
                                                                            className="h-8 px-2 text-xs text-rose-400 hover:bg-rose-950/40 hover:text-rose-300"
                                                                            onClick={() =>
                                                                                setDeletingUser(
                                                                                    user,
                                                                                )
                                                                            }
                                                                        >
                                                                            <Trash2 className="mr-1 h-3.5 w-3.5" />
                                                                            Remove
                                                                        </Button>
                                                                    )}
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

                        {/* Pagination */}
                        <Pagination
                            pagination={users}
                            itemName="users"
                            className="px-4 py-3"
                        />
                    </CardContent>
                </Card>
            </div>

            {/* ── VIEW User Dialog ── */}
            <Dialog
                open={!!viewingUser}
                onOpenChange={(open) => !open && setViewingUser(null)}
            >
                <DialogContent className="border-border bg-card sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <UserCheck className="h-5 w-5 text-primary" />
                            Account Profile
                        </DialogTitle>
                        <DialogDescription>
                            Detailed account information and operational
                            controls.
                        </DialogDescription>
                    </DialogHeader>

                    {viewingUser && (
                        <div className="space-y-4">
                            <div className="flex items-center gap-4 rounded-xl border border-border/80 bg-muted/20 p-4">
                                <AvatarCircle
                                    name={viewingUser.name}
                                    role={viewingUser.role}
                                />
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-semibold">
                                        {viewingUser.name}
                                    </p>
                                    <p className="truncate text-xs text-muted-foreground">
                                        {viewingUser.email}
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                                    <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                        Assigned Role
                                    </p>
                                    <Badge
                                        variant="outline"
                                        className="mt-1 border-primary/40 bg-primary/10 text-primary capitalize"
                                    >
                                        {viewingUser.role}
                                    </Badge>
                                </div>
                                <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                                    <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                        Status
                                    </p>
                                    <Badge
                                        variant="outline"
                                        className={`mt-1 capitalize ${
                                            viewingUser.status === 'active'
                                                ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300'
                                                : viewingUser.status ===
                                                    'inactive'
                                                  ? 'border-amber-500/40 bg-amber-950/40 text-amber-300'
                                                  : 'border-rose-500/40 bg-rose-950/40 text-rose-300'
                                        }`}
                                    >
                                        {viewingUser.status}
                                    </Badge>
                                </div>
                                <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                                    <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                        Creation Date
                                    </p>
                                    <p className="mt-1 text-xs font-medium">
                                        {new Date(
                                            viewingUser.created_at,
                                        ).toLocaleString()}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                                    <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                        Registrations
                                    </p>
                                    <p className="mt-1 text-xs font-medium">
                                        {viewingUser.registrations_count ?? 0}{' '}
                                        Event(s)
                                    </p>
                                </div>
                            </div>

                            {/* Quick Status Toggle Actions */}
                            {(!viewingUser.role?.includes('super-admin') ||
                                isSuperAdmin) && (
                                <div className="space-y-2 rounded-xl border border-border/60 bg-muted/10 p-3">
                                    <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                        Account Access Controls
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {viewingUser.status !== 'active' && (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="border-emerald-500/30 text-xs text-emerald-400 hover:bg-emerald-950/40"
                                                onClick={() => {
                                                    handleToggleStatus(
                                                        viewingUser,
                                                        'active',
                                                    );
                                                    setViewingUser(null);
                                                }}
                                            >
                                                <CheckCircle className="mr-1.5 h-3.5 w-3.5" />
                                                Activate Account
                                            </Button>
                                        )}
                                        {viewingUser.status !== 'inactive' && (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="border-amber-500/30 text-xs text-amber-400 hover:bg-amber-950/40"
                                                onClick={() => {
                                                    handleToggleStatus(
                                                        viewingUser,
                                                        'inactive',
                                                    );
                                                    setViewingUser(null);
                                                }}
                                            >
                                                <UserX className="mr-1.5 h-3.5 w-3.5" />
                                                Deactivate
                                            </Button>
                                        )}
                                        {viewingUser.status !== 'suspended' && (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="border-rose-500/30 text-xs text-rose-400 hover:bg-rose-950/40"
                                                onClick={() => {
                                                    handleToggleStatus(
                                                        viewingUser,
                                                        'suspended',
                                                    );
                                                    setViewingUser(null);
                                                }}
                                            >
                                                <UserX className="mr-1.5 h-3.5 w-3.5" />
                                                Suspend
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    <DialogFooter className="mt-2 flex items-center justify-between">
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                                if (viewingUser) {
                                    void openHistoryModal(viewingUser);
                                    setViewingUser(null);
                                }
                            }}
                        >
                            <History className="mr-1.5 h-4 w-4 text-indigo-400" />
                            View History
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setViewingUser(null)}
                        >
                            Close
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ── ACCOUNT HISTORY Dialog ── */}
            <Dialog
                open={!!historyUser}
                onOpenChange={(open) => !open && setHistoryUser(null)}
            >
                <DialogContent className="max-h-[85vh] overflow-y-auto border-border bg-card sm:max-w-xl">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <History className="h-5 w-5 text-indigo-400" />
                            Account Audit Timeline
                        </DialogTitle>
                        <DialogDescription>
                            Persistent history and activity logs for{' '}
                            {historyUser?.name}.
                        </DialogDescription>
                    </DialogHeader>

                    {isLoadingHistory ? (
                        <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-sm text-muted-foreground">
                            <Activity className="h-6 w-6 animate-spin text-primary" />
                            Loading activity trail...
                        </div>
                    ) : userHistoryLogs.length === 0 ? (
                        <div className="py-10 text-center text-sm text-muted-foreground">
                            No persistent audit logs found for this account.
                        </div>
                    ) : (
                        <div className="relative space-y-4 pl-6 before:absolute before:top-2 before:bottom-2 before:left-2 before:w-[2px] before:bg-border/60">
                            {userHistoryLogs.map((log) => (
                                <div key={log.id} className="group relative">
                                    <span className="absolute top-1.5 -left-6 h-2.5 w-2.5 rounded-full border border-primary/50 bg-primary" />
                                    <div className="space-y-1 rounded-xl border border-border/60 bg-muted/20 p-3 text-xs">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-semibold text-foreground">
                                                {log.action}
                                            </span>
                                            <span className="text-[11px] text-muted-foreground">
                                                {log.created_at_relative}
                                            </span>
                                        </div>
                                        <p className="text-muted-foreground">
                                            {log.description}
                                        </p>
                                        <div className="flex items-center justify-between border-t border-border/40 pt-1 text-[10px] text-muted-foreground">
                                            <span>
                                                Performed by:{' '}
                                                <strong className="text-foreground">
                                                    {log.actor}
                                                </strong>
                                            </span>
                                            <span>{log.created_at}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    <DialogFooter>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setHistoryUser(null)}
                        >
                            Close History
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ── ADD User Dialog ── */}
            <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
                <DialogContent className="border-border bg-card">
                    <DialogHeader>
                        <DialogTitle>Add New User</DialogTitle>
                        <DialogDescription>
                            Create a new user account with initial role and
                            status.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleAddUser} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="add-name">Full Name</Label>
                            <Input
                                id="add-name"
                                required
                                placeholder="e.g. Juan dela Cruz"
                                value={addForm.data.name}
                                onChange={(e) =>
                                    addForm.setData('name', e.target.value)
                                }
                            />
                            <InputError message={addForm.errors.name} />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="add-email">Email Address</Label>
                            <Input
                                id="add-email"
                                type="email"
                                required
                                placeholder="user@example.com"
                                value={addForm.data.email}
                                onChange={(e) =>
                                    addForm.setData('email', e.target.value)
                                }
                            />
                            <InputError message={addForm.errors.email} />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="add-password">
                                Initial Password
                            </Label>
                            <PasswordInput
                                id="add-password"
                                required
                                placeholder="Password"
                                value={addForm.data.password}
                                passwordrules={passwordRules}
                                onChange={(e) =>
                                    addForm.setData('password', e.target.value)
                                }
                            />
                            <PasswordRequirements
                                password={addForm.data.password}
                                id="admin-password-requirements"
                            />
                            <p className="text-[11px] text-muted-foreground">
                                User can change this upon logging into their
                                Account Security center.
                            </p>
                            <InputError message={addForm.errors.password} />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="add-password-confirmation">
                                Confirm Password
                            </Label>
                            <PasswordInput
                                id="add-password-confirmation"
                                required
                                placeholder="Confirm password"
                                value={addForm.data.password_confirmation}
                                passwordrules={passwordRules}
                                onChange={(e) =>
                                    addForm.setData(
                                        'password_confirmation',
                                        e.target.value,
                                    )
                                }
                            />
                            <InputError
                                message={addForm.errors.password_confirmation}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>User Role</Label>
                                <Select
                                    value={addForm.data.role}
                                    onValueChange={(val) =>
                                        addForm.setData('role', val)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="participant">
                                            Participant
                                        </SelectItem>
                                        <SelectItem value="admin">
                                            Admin
                                        </SelectItem>
                                        {isSuperAdmin && (
                                            <SelectItem value="super-admin">
                                                Super Admin
                                            </SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label>Status</Label>
                                <Select
                                    value={addForm.data.status}
                                    onValueChange={(val) =>
                                        addForm.setData('status', val)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="active">
                                            Active
                                        </SelectItem>
                                        {['pending', 'rejected'].includes(
                                            editForm.data.status,
                                        ) && (
                                            <SelectItem
                                                value={editForm.data.status}
                                            >
                                                {editForm.data.status ===
                                                'pending'
                                                    ? 'Pending approval'
                                                    : 'Rejected'}
                                            </SelectItem>
                                        )}
                                        <SelectItem value="inactive">
                                            Inactive
                                        </SelectItem>
                                        <SelectItem value="suspended">
                                            Suspended
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <DialogFooter className="mt-2">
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
                                <UserPlus className="mr-2 h-4 w-4" />
                                Save User
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* ── EDIT User Dialog (Strictly User-Owned Passwords) ── */}
            <Dialog
                open={!!editingUser}
                onOpenChange={(open) => !open && setEditingUser(null)}
            >
                <DialogContent className="border-border bg-card">
                    <DialogHeader>
                        <DialogTitle>Edit User Account</DialogTitle>
                        <DialogDescription>
                            Update profile details, role, or account status.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleUpdateUser} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="edit-name">Full Name</Label>
                            <Input
                                id="edit-name"
                                required
                                value={editForm.data.name}
                                onChange={(e) =>
                                    editForm.setData('name', e.target.value)
                                }
                            />
                            <InputError message={editForm.errors.name} />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="edit-email">Email Address</Label>
                            <Input
                                id="edit-email"
                                type="email"
                                required
                                value={editForm.data.email}
                                onChange={(e) =>
                                    editForm.setData('email', e.target.value)
                                }
                            />
                            <InputError message={editForm.errors.email} />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>User Role</Label>
                                <Select
                                    value={editForm.data.role}
                                    onValueChange={(val) =>
                                        editForm.setData('role', val)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="participant">
                                            Participant
                                        </SelectItem>
                                        <SelectItem value="admin">
                                            Admin
                                        </SelectItem>
                                        {isSuperAdmin && (
                                            <SelectItem value="super-admin">
                                                Super Admin
                                            </SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label>Status</Label>
                                <Select
                                    value={editForm.data.status}
                                    onValueChange={(val) =>
                                        editForm.setData('status', val)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="active">
                                            Active
                                        </SelectItem>
                                        <SelectItem value="inactive">
                                            Inactive
                                        </SelectItem>
                                        <SelectItem value="suspended">
                                            Suspended
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="flex items-start gap-2 rounded-xl border border-border/60 bg-muted/20 p-3 text-xs text-muted-foreground">
                            <Shield className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                            <span>
                                <strong>User-Owned Password Model:</strong>{' '}
                                Passwords can only be updated by the account
                                owner via their Account Security page.
                            </span>
                        </div>

                        <DialogFooter className="mt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setEditingUser(null)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={editForm.processing}
                            >
                                Save Changes
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* ── DELETE Confirmation Dialog ── */}
            <Dialog
                open={!!deletingUser}
                onOpenChange={(open) => !open && setDeletingUser(null)}
            >
                <DialogContent className="border-border bg-card">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-rose-400">
                            <Trash2 className="h-5 w-5" />
                            Remove User Account
                        </DialogTitle>
                        <DialogDescription>
                            Are you sure you want to remove{' '}
                            <strong className="text-foreground">
                                {deletingUser?.name}
                            </strong>
                            ?
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-1 rounded-xl border border-rose-500/30 bg-rose-950/20 p-3 text-xs text-rose-300">
                        <p className="font-semibold">
                            Account Deletion Safeguards:
                        </p>
                        <ul className="list-inside list-disc space-y-0.5 text-rose-300/80">
                            <li>
                                Account will be safely soft-deleted from active
                                directories.
                            </li>
                            <li>
                                Existing event registrations and attendance
                                history are preserved.
                            </li>
                            <li>
                                The audit log records this permanent
                                administrative action.
                            </li>
                        </ul>
                    </div>

                    <DialogFooter className="mt-4">
                        <Button
                            variant="outline"
                            onClick={() => setDeletingUser(null)}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleDeleteUser}
                        >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Confirm Remove
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog
                open={!!reviewingUser}
                onOpenChange={(open) => !open && setReviewingUser(null)}
            >
                <DialogContent className="border-border bg-card">
                    <DialogHeader>
                        <DialogTitle>
                            {reviewingUser?.action === 'approve'
                                ? 'Approve participant registration?'
                                : 'Reject participant registration?'}
                        </DialogTitle>
                        <DialogDescription>
                            {reviewingUser?.action === 'approve'
                                ? `${reviewingUser.user.name} will be able to sign in and use participant features.`
                                : `${reviewingUser?.user.name}'s account will remain unable to sign in.`}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setReviewingUser(null)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant={
                                reviewingUser?.action === 'reject'
                                    ? 'destructive'
                                    : 'default'
                            }
                            disabled={reviewForm.processing}
                            onClick={handleReviewParticipant}
                        >
                            {reviewForm.processing
                                ? 'Saving...'
                                : reviewingUser?.action === 'approve'
                                  ? 'Confirm approval'
                                  : 'Confirm rejection'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

UsersIndex.layout = {
    breadcrumbs,
};
