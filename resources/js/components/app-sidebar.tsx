import { Link, usePage } from '@inertiajs/react';
import {
    Activity,
    BarChart3,
    Calendar,
    CalendarDays,
    CheckSquare,
    ClipboardList,
    LayoutGrid,
    Lock,
    Shield,
    ShieldCheck,
    Sliders,
    Ticket,
    User,
    UserPlus,
    Users,
    UserSearch,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import type { NavGroup, NavItem, SharedData } from '@/types';

export function AppSidebar() {
    const { auth } = usePage<SharedData>().props;
    const isSuperAdmin =
        auth.roles.includes('super-admin') || auth.user?.role === 'super-admin';
    const isAdmin = auth.roles.includes('admin') || auth.user?.role === 'admin';
    const can = (permission: string) => auth.permissions?.includes(permission);

    let mainNavGroups: NavGroup[] = [];

    if (isSuperAdmin) {
        // Super Admin Navigation
        mainNavGroups = [
            {
                title: 'Overview',
                items: [
                    {
                        title: 'Dashboard',
                        href: '/admin/dashboard',
                        icon: LayoutGrid,
                    },
                ],
            },
            {
                title: 'Administration',
                items: [
                    {
                        title: 'User Management',
                        href: '/admin/users',
                        icon: Users,
                        children: [
                            {
                                title: 'Add User',
                                href: '/admin/users?action=add',
                                icon: UserPlus,
                            },
                            {
                                title: 'View Users',
                                href: '/admin/users',
                                icon: UserSearch,
                            },
                        ],
                    },
                    {
                        title: 'Roles and Permissions',
                        href: '/admin/roles',
                        icon: Shield,
                        children: [
                            {
                                title: 'View Roles',
                                href: '/admin/roles',
                                icon: ClipboardList,
                            },
                            {
                                title: 'Create Role',
                                href: '/admin/roles/create',
                                icon: ShieldCheck,
                            },
                            {
                                title: 'Assign Permissions',
                                href: '/admin/roles/permissions',
                                icon: ShieldCheck,
                            },
                        ],
                    },
                ],
            },
            {
                title: 'Events & Operations',
                items: [
                    {
                        title: 'Event Management',
                        href: '/admin/events',
                        icon: Calendar,
                    },
                    {
                        title: 'Registration Management',
                        href: '/admin/registrations',
                        icon: Ticket,
                    },
                    {
                        title: 'Attendance',
                        href: '/admin/attendance',
                        icon: CheckSquare,
                    },
                ],
            },
            {
                title: 'Reports & Analytics',
                items: [
                    {
                        title: 'Analytics and Reports',
                        href: '/admin/reports',
                        icon: BarChart3,
                    },
                ],
            },
            {
                title: 'System',
                items: [
                    {
                        title: 'Activity Logs',
                        href: '/admin/activity-logs',
                        icon: Activity,
                    },
                    {
                        title: 'System Settings',
                        href: '/admin/settings',
                        icon: Sliders,
                    },
                ],
            },
        ];
    } else if (isAdmin) {
        // Admin Navigation: Core event operations + permitted modules
        const permittedModules: NavItem[] = [];
        if (can('manage users')) {
            permittedModules.push({
                title: 'User Management',
                href: '/admin/users',
                icon: Users,
            });
        }
        if (can('manage activity logs')) {
            permittedModules.push({
                title: 'Activity Logs',
                href: '/admin/activity-logs',
                icon: Activity,
            });
        }
        if (can('manage system settings')) {
            permittedModules.push({
                title: 'System Settings',
                href: '/admin/settings',
                icon: Sliders,
            });
        }

        mainNavGroups = [
            {
                title: 'Overview',
                items: [
                    {
                        title: 'Dashboard',
                        href: '/admin/dashboard',
                        icon: LayoutGrid,
                    },
                ],
            },
            {
                title: 'Events & Operations',
                items: [
                    {
                        title: 'Event Management',
                        href: '/admin/events',
                        icon: Calendar,
                    },
                    {
                        title: 'Registration Management',
                        href: '/admin/registrations',
                        icon: Ticket,
                    },
                    {
                        title: 'Attendance',
                        href: '/admin/attendance',
                        icon: CheckSquare,
                    },
                ],
            },
            {
                title: 'Reports & Analytics',
                items: [
                    {
                        title: 'Analytics and Reports',
                        href: '/admin/reports',
                        icon: BarChart3,
                    },
                ],
            },
            ...(permittedModules.length > 0
                ? [
                      {
                          title: 'Permitted Modules',
                          items: permittedModules,
                      },
                  ]
                : []),
        ];
    } else {
        // Participant Navigation
        mainNavGroups = [
            {
                title: 'Overview',
                items: [
                    {
                        title: 'Dashboard',
                        href: '/participant/dashboard',
                        icon: LayoutGrid,
                    },
                ],
            },
            {
                title: 'Events',
                items: [
                    {
                        title: 'Browse Events',
                        href: '/participant/events',
                        icon: CalendarDays,
                    },
                    {
                        title: 'My Events',
                        href: '/participant/my-events',
                        icon: Ticket,
                    },
                ],
            },
            {
                title: 'Account Settings',
                items: [
                    {
                        title: 'My Profile',
                        href: '/settings/profile',
                        icon: User,
                    },
                    {
                        title: 'Account Security',
                        href: '/settings/security',
                        icon: Lock,
                    },
                ],
            },
        ];
    }

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain groups={mainNavGroups} />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
