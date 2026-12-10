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
    QrCode,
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
        auth.roles?.includes('super-admin') || auth.user?.role === 'super-admin';
    const isAdmin =
        !isSuperAdmin &&
        (auth.roles?.includes('admin') || auth.user?.role === 'admin');
    const can = (permission: string) =>
        isSuperAdmin || (auth.permissions ?? []).includes(permission);

    let mainNavGroups: NavGroup[] = [];

    if (isSuperAdmin) {
        // Super Admin Navigation: Complete administrative suite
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
                        title: 'Attendance Management',
                        href: '/admin/attendance',
                        icon: CheckSquare,
                    },
                ],
            },
            {
                title: 'Reports & Analytics',
                items: [
                    {
                        title: 'Reports',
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
    } else if (isAdmin) {
        // Admin Navigation: Administrative & operational modules based on assigned permissions
        const adminItems: NavItem[] = [];
        if (can('view users') || can('manage users')) {
            const userChildren: NavItem[] = [];
            if (can('create users') || can('manage users')) {
                userChildren.push({
                    title: 'Add User',
                    href: '/admin/users?action=add',
                    icon: UserPlus,
                });
            }
            userChildren.push({
                title: 'View Users',
                href: '/admin/users',
                icon: UserSearch,
            });

            adminItems.push({
                title: 'User Management',
                href: '/admin/users',
                icon: Users,
                ...(userChildren.length > 1 ? { children: userChildren } : {}),
            });
        }
        if (can('manage roles') || can('manage permissions')) {
            adminItems.push({
                title: 'Roles and Permissions',
                href: '/admin/roles',
                icon: Shield,
                children: [
                    {
                        title: 'View Roles',
                        href: '/admin/roles',
                        icon: ClipboardList,
                    },
                    ...(can('manage roles')
                        ? [
                              {
                                  title: 'Create Role',
                                  href: '/admin/roles/create',
                                  icon: ShieldCheck,
                              },
                          ]
                        : []),
                    {
                        title: 'Assign Permissions',
                        href: '/admin/roles/permissions',
                        icon: ShieldCheck,
                    },
                ],
            });
        }

        const operationsItems: NavItem[] = [];
        if (can('view events') || can('manage events')) {
            operationsItems.push({
                title: 'Event Management',
                href: '/admin/events',
                icon: Calendar,
            });
        }
        if (can('view registrations') || can('manage registrations')) {
            operationsItems.push({
                title: 'Registration Management',
                href: '/admin/registrations',
                icon: Ticket,
            });
        }
        if (can('view attendance') || can('manage attendance')) {
            operationsItems.push({
                title: 'Attendance Management',
                href: '/admin/attendance',
                icon: CheckSquare,
            });
        }

        const reportsItems: NavItem[] = [];
        if (can('view reports') || can('manage reports')) {
            reportsItems.push({
                title: 'Reports',
                href: '/admin/reports',
                icon: BarChart3,
            });
        }

        const systemItems: NavItem[] = [];
        if (can('view activity logs') || can('manage activity logs')) {
            systemItems.push({
                title: 'Activity Logs',
                href: '/admin/activity-logs',
                icon: Activity,
            });
        }
        if (can('manage system settings')) {
            systemItems.push({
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
            ...(adminItems.length > 0
                ? [
                      {
                          title: 'Administration',
                          items: adminItems,
                      },
                  ]
                : []),
            ...(operationsItems.length > 0
                ? [
                      {
                          title: 'Events & Operations',
                          items: operationsItems,
                      },
                  ]
                : []),
            ...(reportsItems.length > 0
                ? [
                      {
                          title: 'Reports & Analytics',
                          items: reportsItems,
                      },
                  ]
                : []),
            ...(systemItems.length > 0
                ? [
                      {
                          title: 'System',
                          items: systemItems,
                      },
                  ]
                : []),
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
    } else {
        // Participant Navigation: Self-service participant features
        const participantItems: NavItem[] = [];
        if (can('view published events')) {
            participantItems.push({
                title: 'Published Events',
                href: '/participant/events',
                icon: CalendarDays,
            });
        }
        if (can('view own registrations')) {
            participantItems.push({
                title: 'My Registrations',
                href: '/participant/my-events',
                icon: Ticket,
            });
        }
        if (can('view own tickets')) {
            participantItems.push({
                title: 'My Tickets',
                href: '/participant/my-events?tab=tickets',
                icon: QrCode,
            });
        }
        if (can('view own attendance')) {
            participantItems.push({
                title: 'My Attendance',
                href: '/participant/my-events?tab=attendance',
                icon: CheckSquare,
            });
        }

        const accountItems: NavItem[] = [];
        if (can('manage own profile')) {
            accountItems.push({
                title: 'My Profile',
                href: '/settings/profile',
                icon: User,
            });
        }
        accountItems.push({
            title: 'Account Security',
            href: '/settings/security',
            icon: Lock,
        });

        // Authorized administrative modules for participants who have direct permission grants
        const permittedAdminItems: NavItem[] = [];
        if (can('view users') || can('manage users')) {
            permittedAdminItems.push({
                title: 'User Management',
                href: '/admin/users',
                icon: Users,
            });
        }
        if (can('view events') || can('manage events')) {
            permittedAdminItems.push({
                title: 'Event Management',
                href: '/admin/events',
                icon: Calendar,
            });
        }
        if (can('view registrations') || can('manage registrations')) {
            permittedAdminItems.push({
                title: 'Registration Management',
                href: '/admin/registrations',
                icon: Ticket,
            });
        }
        if (can('view attendance') || can('manage attendance')) {
            permittedAdminItems.push({
                title: 'Attendance Management',
                href: '/admin/attendance',
                icon: CheckSquare,
            });
        }
        if (can('view reports') || can('manage reports')) {
            permittedAdminItems.push({
                title: 'Reports',
                href: '/admin/reports',
                icon: BarChart3,
            });
        }
        if (can('view activity logs') || can('manage activity logs')) {
            permittedAdminItems.push({
                title: 'Activity Logs',
                href: '/admin/activity-logs',
                icon: Activity,
            });
        }

        mainNavGroups = [
            {
                title: 'Overview',
                items: [
                    {
                        title: 'Dashboard',
                        href: permittedAdminItems.length > 0
                            ? '/admin/dashboard'
                            : '/participant/dashboard',
                        icon: LayoutGrid,
                    },
                ],
            },
            ...(participantItems.length > 0
                ? [
                      {
                          title: 'Events',
                          items: participantItems,
                      },
                  ]
                : []),
            ...(permittedAdminItems.length > 0
                ? [
                      {
                          title: 'Permitted Admin Modules',
                          items: permittedAdminItems,
                      },
                  ]
                : []),
            {
                title: 'Account Settings',
                items: accountItems,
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
