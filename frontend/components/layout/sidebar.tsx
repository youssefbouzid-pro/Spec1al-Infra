'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronLeft, ChevronRight, LogOut, Settings, UserCog } from 'lucide-react';
import { NAV_GROUPS, type NavItem } from '@/components/layout/nav-items';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/providers/auth-provider';
import { useActiveAlerts } from '@/hooks/use-active-alerts';
import { getInitials } from '@/lib/format';
import { cn } from '@/lib/utils';
import { humanizeEnum } from '@/lib/format';

const COLLAPSE_KEY = 'cloudops:sidebar-collapsed';

function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function Brand({ collapsed }: { collapsed: boolean }) {
  return (
    <Link
      href="/"
      className={cn(
        'flex items-center gap-3 rounded-lg px-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-white/40',
        collapsed && 'justify-center',
      )}
      aria-label="Spec1al-Infra home"
    >
      {collapsed ? (
        <Image
          src="/brand/special-infra-symbol-reversed.svg"
          alt="Spec1al-Infra"
          width={64}
          height={64}
          unoptimized
          className="size-8 shrink-0"
        />
      ) : (
        <span className="min-w-0">
          <Image
            src="/brand/special-infra-logo-reversed.svg"
            alt="Spec1al-Infra"
            width={364}
            height={84}
            unoptimized
            className="h-9 w-auto"
          />
          <span className="mt-1 block text-[10px] font-medium uppercase tracking-[0.14em] text-sidebar-muted">
            Infrastructure console
          </span>
        </span>
      )}
    </Link>
  );
}

interface SidebarContentProps {
  collapsed: boolean;
  onNavigate?: () => void;
  onToggleCollapse?: () => void;
  showCollapseToggle?: boolean;
}

function SidebarContent({
  collapsed,
  onNavigate,
  onToggleCollapse,
  showCollapseToggle,
}: SidebarContentProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const alertsQuery = useActiveAlerts(8);
  const activeAlertCount = alertsQuery.data?.meta.total ?? 0;

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div
        className={cn(
          'flex h-16 items-center border-b border-sidebar-border px-3',
          collapsed ? 'justify-center' : 'justify-between gap-2',
        )}
      >
        <Brand collapsed={collapsed} />
        {showCollapseToggle && !collapsed ? (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            className="text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            <ChevronLeft />
          </Button>
        ) : null}
      </div>

      {showCollapseToggle && collapsed ? (
        <div className="flex justify-center px-2 pt-3">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={onToggleCollapse}
                aria-label="Expand sidebar"
                className="text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              >
                <ChevronRight />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">Expand sidebar</TooltipContent>
          </Tooltip>
        </div>
      ) : null}

      <nav className="flex-1 space-y-6 overflow-y-auto px-2.5 py-4" aria-label="Main navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!collapsed ? (
              <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-sidebar-muted">
                {group.label}
              </p>
            ) : (
              <div className="mx-auto mb-2 h-px w-6 bg-sidebar-border" aria-hidden="true" />
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(pathname, item);
                const Icon = item.icon;
                const showBadge = item.href === '/alerts' && activeAlertCount > 0;
                const link = (
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white/40',
                      collapsed && 'justify-center px-0',
                      active
                        ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                        : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                    )}
                  >
                    {active ? (
                      <span
                        className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-primary"
                        aria-hidden="true"
                      />
                    ) : null}
                    <span className="relative">
                      <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                      {collapsed && showBadge ? (
                        <span
                          className="absolute -right-1 -top-1 size-2 rounded-full bg-red-500 ring-2 ring-sidebar"
                          aria-hidden="true"
                        />
                      ) : null}
                    </span>
                    {!collapsed ? (
                      <>
                        <span className="flex-1 truncate">{item.label}</span>
                        {showBadge ? (
                          <span className="rounded-full bg-red-500/90 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                            {activeAlertCount > 99 ? '99+' : activeAlertCount}
                          </span>
                        ) : null}
                      </>
                    ) : null}
                  </Link>
                );
                return (
                  <li key={item.href}>
                    {collapsed ? (
                      <Tooltip>
                        <TooltipTrigger asChild>{link}</TooltipTrigger>
                        <TooltipContent side="right">
                          {item.label}
                          {showBadge ? ` (${activeAlertCount} active)` : ''}
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      link
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-sidebar-border p-2.5">
        {user ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Open user menu"
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-lg p-2 text-left outline-none transition-colors hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-white/40',
                  collapsed && 'justify-center p-1.5',
                )}
              >
                <Avatar className="size-8 ring-1 ring-white/10">
                  <AvatarFallback className="bg-white/10 text-[11px] font-semibold text-white">
                    {getInitials(user.fullName)}
                  </AvatarFallback>
                </Avatar>
                {!collapsed ? (
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-white">
                      {user.fullName}
                    </span>
                    <span className="block truncate text-[11px] text-sidebar-muted">
                      {humanizeEnum(user.role)}
                    </span>
                  </span>
                ) : null}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start" className="w-56">
              <DropdownMenuLabel className="normal-case tracking-normal">
                <span className="block truncate text-sm font-medium text-foreground">{user.fullName}</span>
                <span className="block truncate text-xs font-normal text-muted-foreground">{user.email}</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/settings">
                  <UserCog />
                  Profile settings
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/settings?tab=appearance">
                  <Settings />
                  Appearance
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={(event) => {
                  event.preventDefault();
                  void logout();
                }}
                className="text-destructive focus:bg-destructive/10 focus:text-destructive"
              >
                <LogOut />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <div className="h-12" />
        )}
      </div>
    </div>
  );
}

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onMobileOpenChange,
}: SidebarProps) {
  return (
    <>
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 hidden border-r border-sidebar-border transition-[width] duration-200 ease-out lg:block',
          collapsed ? 'w-[68px]' : 'w-64',
        )}
        aria-label="Sidebar"
      >
        <SidebarContent
          collapsed={collapsed}
          onToggleCollapse={onToggleCollapse}
          showCollapseToggle
        />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetContent side="left" className="w-72 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarContent collapsed={false} onNavigate={() => onMobileOpenChange(false)} />
        </SheetContent>
      </Sheet>
    </>
  );
}

export function useSidebarCollapsed() {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(COLLAPSE_KEY);
      if (stored === '1') setCollapsed(true);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggle = () => {
    setCollapsed((previous) => {
      const next = !previous;
      try {
        window.localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  return { collapsed, toggle, setCollapsed };
}
