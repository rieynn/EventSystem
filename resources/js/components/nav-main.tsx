import { useEffect, useState } from 'react';
import { Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
} from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import type { NavGroup, NavItem } from '@/types';

function NavItemWithChildren({ item }: { item: NavItem }) {
    const { isCurrentUrl } = useCurrentUrl();
    const isChildActive =
        item.children?.some((child) => isCurrentUrl(child.href)) ?? false;
    const isParentActive = isCurrentUrl(item.href);

    const [isOpen, setIsOpen] = useState(isChildActive || isParentActive);

    useEffect(() => {
        if (isChildActive || isParentActive) {
            setIsOpen(true);
        }
    }, [isChildActive, isParentActive]);

    return (
        <Collapsible
            open={isOpen}
            onOpenChange={setIsOpen}
            className="group/collapsible"
        >
            <SidebarMenuItem>
                <CollapsibleTrigger asChild>
                    <SidebarMenuButton
                        isActive={isChildActive || isParentActive}
                        tooltip={{ children: item.title }}
                        className="w-full transition-colors"
                    >
                        {item.icon && (
                            <item.icon className="h-4 w-4 shrink-0" />
                        )}
                        <span className="truncate">{item.title}</span>
                        <ChevronRight className="ml-auto h-4 w-4 shrink-0 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                    </SidebarMenuButton>
                </CollapsibleTrigger>
                <CollapsibleContent className="transition-all ease-in-out">
                    <SidebarMenuSub>
                        {item.children?.map((child) => (
                            <SidebarMenuSubItem key={child.title}>
                                <SidebarMenuSubButton
                                    asChild
                                    isActive={isCurrentUrl(child.href)}
                                    className="transition-colors"
                                >
                                    <Link href={child.href} prefetch>
                                        {child.icon && (
                                            <child.icon className="mr-1 h-3.5 w-3.5 shrink-0" />
                                        )}
                                        <span className="truncate">
                                            {child.title}
                                        </span>
                                    </Link>
                                </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                        ))}
                    </SidebarMenuSub>
                </CollapsibleContent>
            </SidebarMenuItem>
        </Collapsible>
    );
}

export function NavMain({ groups }: { items?: any[]; groups: NavGroup[] }) {
    const { isCurrentUrl } = useCurrentUrl();

    return (
        <>
            {groups.map((group) => (
                <SidebarGroup key={group.title} className="mt-2 px-2 py-0">
                    <SidebarGroupLabel className="text-xs font-semibold tracking-wider text-muted-foreground uppercase select-none">
                        {group.title}
                    </SidebarGroupLabel>
                    <SidebarMenu>
                        {group.items.map((item) =>
                            item.children && item.children.length > 0 ? (
                                <NavItemWithChildren
                                    key={item.title}
                                    item={item}
                                />
                            ) : (
                                <SidebarMenuItem key={item.title}>
                                    <SidebarMenuButton
                                        asChild
                                        isActive={isCurrentUrl(item.href)}
                                        tooltip={{ children: item.title }}
                                        className="transition-colors"
                                    >
                                        <Link href={item.href} prefetch>
                                            {item.icon && (
                                                <item.icon className="h-4 w-4 shrink-0" />
                                            )}
                                            <span className="truncate">
                                                {item.title}
                                            </span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            ),
                        )}
                    </SidebarMenu>
                </SidebarGroup>
            ))}
        </>
    );
}
