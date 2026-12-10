import { useMemo, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    Activity,
    BarChart3,
    Calendar,
    CheckCircle,
    CheckSquare,
    ChevronDown,
    Download,
    Edit2,
    Eye,
    Globe,
    History,
    Lock,
    Plus,
    Save,
    Search,
    Settings,
    Shield,
    ShieldCheck,
    Ticket,
    Trash2,
    UserCheck,
    UserPlus,
    Users,
    UserX,
    Zap,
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

type PermissionItem = {
    id: number;
    name: string;
    guard_name: string;
};

type Props = {
    users: PaginatedData<
        User & {
            registrations_count?: number;
            role_permissions?: string[];
            direct_permissions?: string[];
            effective_permissions?: string[];
        }
    >;
    pendingParticipants: number;
    passwordRules: string;
    filters: {
        search?: string;
        role?: string;
        status?: string;
    };
    allPermissions?: PermissionItem[];
    permissionGroups?: Record<string, string[]>;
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
    allPermissions = [],
    permissionGroups = DEFAULT_CATEGORIES,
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
        (User & { registrations_count?: number; role_permissions?: string[]; direct_permissions?: string[] }) | null
    >(null);
    const [editingUser, setEditingUser] = useState<
        (User & { role_permissions?: string[]; direct_permissions?: string[] }) | null
    >(null);
    const [deletingUser, setDeletingUser] = useState<User | null>(null);
    const [reviewingUser, setReviewingUser] = useState<{
        user: User;
        action: 'approve' | 'reject';
    } | null>(null);

    // Individual Permissions state
    const [permissionsUser, setPermissionsUser] = useState<
        (User & { role_permissions?: string[]; direct_permissions?: string[] }) | null
    >(null);
    const [directPermissions, setDirectPermissions] = useState<string[]>([]);
    const [savingPermissions, setSavingPermissions] = useState(false);
    const [expandedPermissionCategories, setExpandedPermissionCategories] =
        useState<Set<string>>(new Set());

    const openPermissionsModal = (
        user: User & { role_permissions?: string[]; direct_permissions?: string[] },
    ) => {
        setPermissionsUser(user);
        setDirectPermissions(user.direct_permissions ?? []);
        setExpandedPermissionCategories(new Set());
    };

    const toggleDirectPermission = (permName: string) => {
        setDirectPermissions((prev) =>
            prev.includes(permName)
                ? prev.filter((p) => p !== permName)
                : [...prev, permName],
        );
    };

    const handleSaveIndividualPermissions = (e: React.FormEvent) => {
        e.preventDefault();
        if (!permissionsUser) return;
        setSavingPermissions(true);
        router.put(
            `/admin/users/${permissionsUser.id}/permissions`,
            { permissions: directPermissions },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setPermissionsUser(null);
                    setSavingPermissions(false);
                },
                onError: () => {
                    setSavingPermissions(false);
                },
            },
        );
    };

    const userCategories = useMemo(() => {
        const sourceGroups = permissionGroups || DEFAULT_CATEGORIES;
        const availablePerms =
            allPermissions.length > 0
                ? allPermissions
                : Object.values(sourceGroups)
                      .flat()
                      .map((name, i) => ({
                          id: i + 1,
                          name,
                          guard_name: 'web',
                      }));
        const allAvailableNames = new Set(availablePerms.map((p) => p.name));
        const categorized = new Set<string>();

        const groups: { category: string; perms: PermissionItem[] }[] = [];

        Object.entries(sourceGroups).forEach(([category, permNames]) => {
            const perms = permNames
                .filter((name) => allAvailableNames.has(name))
                .map((name) => availablePerms.find((p) => p.name === name)!)
                .filter(Boolean);

            if (perms.length > 0) {
                perms.forEach((p) => categorized.add(p.name));
                groups.push({ category, perms });
            }
        });

        const remaining = availablePerms.filter((p) => !categorized.has(p.name));
        if (remaining.length > 0) {
            groups.push({ category: 'Other Permissions', perms: remaining });
        }

        return groups;
    }, [allPermissions, permissionGroups]);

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
                                                                    {isSuperAdmin && (
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="sm"
                                                                            className="h-8 px-2 text-xs text-purple-400 hover:bg-purple-950/40 hover:text-purple-300"
                                                                            onClick={() =>
                                                                                openPermissionsModal(
                                                                                    user,
                                                                                )
                                                                            }
                                                                        >
                                                                            <ShieldCheck className="mr-1 h-3.5 w-3.5" />
                                                                            Permissions
                                                                        </Button>
                                                                    )}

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

                            {/* INDIVIDUAL PERMISSIONS Section */}
                            <div className="space-y-3 rounded-xl border border-purple-500/30 bg-purple-950/15 p-3.5">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-1.5">
                                        <ShieldCheck className="h-4 w-4 text-purple-400" />
                                        <span className="text-xs font-bold tracking-wider text-purple-300 uppercase">
                                            Individual Permissions
                                        </span>
                                    </div>
                                    {isSuperAdmin && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            className="h-7 border-purple-500/40 text-xs text-purple-300 hover:bg-purple-950/40"
                                            onClick={() => {
                                                openPermissionsModal(viewingUser);
                                                setViewingUser(null);
                                            }}
                                        >
                                            Manage Permissions
                                        </Button>
                                    )}
                                </div>
                                <div className="flex flex-wrap gap-2 text-xs">
                                    <Badge variant="outline" className="border-border/80 bg-muted/40">
                                        Role: <span className="ml-1 font-semibold capitalize">{viewingUser.role}</span>
                                    </Badge>
                                    <Badge variant="outline" className="border-blue-500/30 bg-blue-950/30 text-blue-300">
                                        {viewingUser.role_permissions?.length ?? 0} Inherited from Role
                                    </Badge>
                                    <Badge variant="outline" className="border-purple-500/30 bg-purple-950/30 text-purple-300">
                                        {viewingUser.direct_permissions?.length ?? 0} Direct Assigned
                                    </Badge>
                                </div>
                                <p className="text-[11px] text-muted-foreground">
                                    {viewingUser.role === 'super-admin'
                                        ? 'Super Admin automatically has full system capabilities.'
                                        : 'View inherited permissions or grant individual permissions directly to this user.'}
                                </p>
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

            {/* ── INDIVIDUAL PERMISSIONS Dialog ── */}
            <Dialog
                open={!!permissionsUser}
                onOpenChange={(open) => !open && setPermissionsUser(null)}
            >
                <DialogContent className="max-h-[90vh] overflow-y-auto border-border bg-card sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-lg">
                            <ShieldCheck className="h-5 w-5 text-purple-400" />
                            INDIVIDUAL PERMISSIONS
                        </DialogTitle>
                        <DialogDescription>
                            Configure direct user permissions for{' '}
                            <strong className="text-foreground">
                                {permissionsUser?.name}
                            </strong>{' '}
                            ({permissionsUser?.email}).
                        </DialogDescription>
                    </DialogHeader>

                    {permissionsUser && (
                        <div className="space-y-4 py-2">
                            {/* User & Role Overview Banner */}
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/20 p-4">
                                <div className="flex items-center gap-3">
                                    <AvatarCircle
                                        name={permissionsUser.name}
                                        role={permissionsUser.role}
                                    />
                                    <div>
                                        <p className="font-semibold">
                                            {permissionsUser.name}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {permissionsUser.email}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Badge
                                        variant="outline"
                                        className="border-primary/40 bg-primary/10 text-primary capitalize"
                                    >
                                        Role: {permissionsUser.role}
                                    </Badge>
                                    <Badge variant="secondary" className="text-xs">
                                        {permissionsUser.role_permissions?.length ?? 0}{' '}
                                        Inherited from Role
                                    </Badge>
                                    <Badge
                                        variant="default"
                                        className="bg-purple-600 text-xs text-white"
                                    >
                                        {directPermissions.length} Direct Assigned
                                    </Badge>
                                </div>
                            </div>

                            {/* Explanatory Legend */}
                            <div className="grid grid-cols-1 gap-2.5 rounded-lg border border-border/50 bg-muted/10 p-3 text-xs sm:grid-cols-2">
                                <div className="flex items-center gap-2">
                                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-blue-500/20 text-blue-400">
                                        <Shield className="h-3 w-3" />
                                    </div>
                                    <span className="text-muted-foreground">
                                        <strong className="text-foreground">
                                            Inherited from Role:
                                        </strong>{' '}
                                        Active via the {permissionsUser.role} role.
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-purple-500/20 text-purple-400">
                                        <Zap className="h-3 w-3" />
                                    </div>
                                    <span className="text-muted-foreground">
                                        <strong className="text-foreground">
                                            Direct Permission:
                                        </strong>{' '}
                                        Assigned directly to this individual user.
                                    </span>
                                </div>
                            </div>

                            {permissionsUser.role === 'super-admin' ? (
                                <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-4 text-sm text-blue-300">
                                    Super Admin accounts automatically possess all
                                    available system permissions. Individual
                                    permissions cannot be restricted.
                                </div>
                            ) : (
                                <div className="space-y-2.5">
                                    {userCategories.map(({ category, perms }) => {
                                        const Icon =
                                            CATEGORY_ICONS[category] || Shield;
                                        const permNames = perms.map((p) => p.name);
                                        const inheritedNames = new Set(
                                            permissionsUser.role_permissions ?? [],
                                        );
                                        const directInCat = perms.filter((p) =>
                                            directPermissions.includes(p.name),
                                        );
                                        const inheritedInCat = perms.filter((p) =>
                                            inheritedNames.has(p.name),
                                        );
                                        const isOpen =
                                            expandedPermissionCategories.has(category);

                                        return (
                                            <div
                                                key={category}
                                                className="overflow-hidden rounded-lg border border-border/50 bg-card/40 transition-colors"
                                            >
                                                {/* Category Accordion Header */}
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setExpandedPermissionCategories(
                                                            (prev) => {
                                                                const next = new Set(
                                                                    prev,
                                                                );
                                                                if (next.has(category)) {
                                                                    next.delete(
                                                                        category,
                                                                    );
                                                                } else {
                                                                    next.add(category);
                                                                }
                                                                return next;
                                                            },
                                                        );
                                                    }}
                                                    className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/40"
                                                >
                                                    <div className="flex min-w-0 items-center gap-2.5">
                                                        <Icon className="h-4 w-4 shrink-0 text-primary" />
                                                        <span className="truncate text-xs font-bold tracking-wider text-foreground uppercase">
                                                            {category}
                                                        </span>
                                                        <div className="flex shrink-0 items-center gap-1.5">
                                                            {inheritedInCat.length >
                                                                0 && (
                                                                <Badge
                                                                    variant="outline"
                                                                    className="border-blue-500/40 text-[10px] text-blue-300"
                                                                >
                                                                    {
                                                                        inheritedInCat.length
                                                                    }{' '}
                                                                    inherited
                                                                </Badge>
                                                            )}
                                                            {directInCat.length >
                                                                0 && (
                                                                <Badge
                                                                    variant="secondary"
                                                                    className="bg-purple-950/60 text-[10px] text-purple-300"
                                                                >
                                                                    {
                                                                        directInCat.length
                                                                    }{' '}
                                                                    direct
                                                                </Badge>
                                                            )}
                                                        </div>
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
                                                    className={`grid transition-[grid-template-rows] duration-200 ease-in-out ${
                                                        isOpen
                                                            ? 'grid-rows-[1fr]'
                                                            : 'grid-rows-[0fr]'
                                                    }`}
                                                >
                                                    <div className="overflow-hidden">
                                                        <div className="space-y-3 border-t border-border/40 bg-muted/10 px-4 py-3">
                                                            {/* Quick Select Non-Inherited */}
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className="text-[11px] text-muted-foreground">
                                                                    {
                                                                        directInCat.length
                                                                    }{' '}
                                                                    direct assigned
                                                                    &bull;{' '}
                                                                    {
                                                                        inheritedInCat.length
                                                                    }{' '}
                                                                    from role
                                                                </span>
                                                                <div className="flex items-center gap-1.5">
                                                                    <Button
                                                                        type="button"
                                                                        variant="ghost"
                                                                        size="sm"
                                                                        className="h-6 px-2 text-[11px]"
                                                                        onClick={() => {
                                                                            const assignable =
                                                                                permNames.filter(
                                                                                    (
                                                                                        n,
                                                                                    ) =>
                                                                                        !inheritedNames.has(
                                                                                            n,
                                                                                        ),
                                                                                );
                                                                            setDirectPermissions(
                                                                                (
                                                                                    prev,
                                                                                ) =>
                                                                                    Array.from(
                                                                                        new Set(
                                                                                            [
                                                                                                ...prev,
                                                                                                ...assignable,
                                                                                            ],
                                                                                        ),
                                                                                    ),
                                                                            );
                                                                        }}
                                                                    >
                                                                        Select All Extra
                                                                    </Button>
                                                                    <Button
                                                                        type="button"
                                                                        variant="ghost"
                                                                        size="sm"
                                                                        className="h-6 px-2 text-[11px] text-muted-foreground hover:text-foreground"
                                                                        onClick={() => {
                                                                            setDirectPermissions(
                                                                                (
                                                                                    prev,
                                                                                ) =>
                                                                                    prev.filter(
                                                                                        (
                                                                                            n,
                                                                                        ) =>
                                                                                            !permNames.includes(
                                                                                                n,
                                                                                            ),
                                                                                    ),
                                                                            );
                                                                        }}
                                                                    >
                                                                        Clear Direct
                                                                    </Button>
                                                                </div>
                                                            </div>

                                                            {/* Permissions Grid */}
                                                            <div className="grid gap-2 sm:grid-cols-2">
                                                                {perms.map(
                                                                    (perm) => {
                                                                        const isInherited =
                                                                            inheritedNames.has(
                                                                                perm.name,
                                                                            );
                                                                        const isDirect =
                                                                            directPermissions.includes(
                                                                                perm.name,
                                                                            );

                                                                        if (
                                                                            isInherited
                                                                        ) {
                                                                            return (
                                                                                <div
                                                                                    key={
                                                                                        perm.id
                                                                                    }
                                                                                    className="flex items-center justify-between rounded-lg border border-blue-500/30 bg-blue-950/20 p-2.5 text-blue-200"
                                                                                >
                                                                                    <div className="flex items-center space-x-2.5 truncate">
                                                                                        <Checkbox
                                                                                            checked
                                                                                            disabled
                                                                                            className="opacity-70"
                                                                                        />
                                                                                        <span className="truncate font-mono text-xs font-medium">
                                                                                            {
                                                                                                perm.name
                                                                                            }
                                                                                        </span>
                                                                                    </div>
                                                                                    <Badge
                                                                                        variant="outline"
                                                                                        className="shrink-0 border-blue-500/40 text-[9px] text-blue-300 capitalize"
                                                                                    >
                                                                                        Inherited
                                                                                    </Badge>
                                                                                </div>
                                                                            );
                                                                        }

                                                                        return (
                                                                            <div
                                                                                key={
                                                                                    perm.id
                                                                                }
                                                                                className={`flex cursor-pointer items-center justify-between rounded-lg border p-2.5 transition-colors ${
                                                                                    isDirect
                                                                                        ? 'border-purple-500/50 bg-purple-950/30 text-purple-200'
                                                                                        : 'border-border/60 bg-muted/20 hover:bg-muted/50 text-foreground'
                                                                                }`}
                                                                                onClick={() =>
                                                                                    toggleDirectPermission(
                                                                                        perm.name,
                                                                                    )
                                                                                }
                                                                            >
                                                                                <div className="flex items-center space-x-2.5 truncate">
                                                                                    <Checkbox
                                                                                        checked={
                                                                                            isDirect
                                                                                        }
                                                                                        onCheckedChange={() =>
                                                                                            toggleDirectPermission(
                                                                                                perm.name,
                                                                                            )
                                                                                        }
                                                                                    />
                                                                                    <span className="truncate font-mono text-xs font-medium">
                                                                                        {
                                                                                            perm.name
                                                                                        }
                                                                                    </span>
                                                                                </div>
                                                                                {isDirect && (
                                                                                    <Badge
                                                                                        variant="default"
                                                                                        className="shrink-0 bg-purple-600 text-[9px] text-white"
                                                                                    >
                                                                                        Direct
                                                                                    </Badge>
                                                                                )}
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
                                    })}
                                </div>
                            )}

                            <DialogFooter className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/50 pt-4">
                                <div className="text-xs text-muted-foreground">
                                    {directPermissions.length} direct
                                    permission(s) selected for assignment.
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setPermissionsUser(null)}
                                    >
                                        Cancel
                                    </Button>
                                    {permissionsUser.role !== 'super-admin' && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            disabled={savingPermissions}
                                            onClick={
                                                handleSaveIndividualPermissions
                                            }
                                            className="bg-purple-600 text-white hover:bg-purple-700"
                                        >
                                            <Save className="mr-1.5 h-4 w-4" />
                                            Save Individual Permissions
                                        </Button>
                                    )}
                                </div>
                            </DialogFooter>
                        </div>
                    )}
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

                        {/* INDIVIDUAL PERMISSIONS Section in Edit Dialog */}
                        {isSuperAdmin && editingUser && (
                            <div className="space-y-2.5 rounded-xl border border-purple-500/30 bg-purple-950/15 p-3.5">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-1.5">
                                        <ShieldCheck className="h-4 w-4 text-purple-400" />
                                        <span className="text-xs font-bold tracking-wider text-purple-300 uppercase">
                                            Individual Permissions
                                        </span>
                                    </div>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        className="h-7 border-purple-500/40 text-xs text-purple-300 hover:bg-purple-950/40"
                                        onClick={() => {
                                            openPermissionsModal(editingUser);
                                            setEditingUser(null);
                                        }}
                                    >
                                        Configure Permissions
                                    </Button>
                                </div>
                                <div className="flex flex-wrap gap-2 text-xs">
                                    <Badge variant="outline" className="border-blue-500/30 bg-blue-950/30 text-blue-300">
                                        {editingUser.role_permissions?.length ?? 0} Inherited from Role
                                    </Badge>
                                    <Badge variant="outline" className="border-purple-500/30 bg-purple-950/30 text-purple-300">
                                        {editingUser.direct_permissions?.length ?? 0} Direct Assigned
                                    </Badge>
                                </div>
                                <p className="text-[11px] text-muted-foreground">
                                    Assign direct user permissions that augment role inheritance.
                                </p>
                            </div>
                        )}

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
