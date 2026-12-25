'use client';

import Link from 'next/link';
import { LogOut, Menu, Search, Settings, UserCog } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Breadcrumbs } from '@/components/layout/breadcrumbs';
import { NotificationsMenu } from '@/components/layout/notifications-menu';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { useAuth } from '@/providers/auth-provider';
import { getInitials } from '@/lib/format';

interface TopbarProps {
  onOpenMobile: () => void;
  onOpenSearch: () => void;
}

export function Topbar({ onOpenMobile, onOpenSearch }: TopbarProps) {
  const { user, logout } = useAuth();

  return (
    <header className="glass-topbar sticky top-0 z-30 flex h-16 items-center gap-2 px-3 sm:gap-3 sm:px-5 lg:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        aria-label="Open navigation"
        onClick={onOpenMobile}
      >
        <Menu className="size-5" />
      </Button>

      <div className="min-w-0 flex-1">
        <Breadcrumbs />
      </div>

      <button
        type="button"
        onClick={onOpenSearch}
        className="hidden h-9 w-56 items-center gap-2 rounded-lg border border-input bg-background/70 px-3 text-left text-sm text-muted-foreground shadow-sm transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:flex xl:w-72"
        aria-label="Search infrastructure"
      >
        <Search className="size-4 shrink-0" aria-hidden="true" />
        <span className="flex-1 truncate">Search infrastructure…</span>
        <kbd className="rounded border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
          ⌘K
        </kbd>
      </button>
      <Button
        variant="ghost"
        size="icon"
        className="text-muted-foreground hover:text-foreground md:hidden"
        aria-label="Search infrastructure"
        onClick={onOpenSearch}
      >
        <Search className="size-[18px]" />
      </Button>

      <div className="flex items-center gap-0.5 sm:gap-1">
        <NotificationsMenu />
        <ThemeToggle />
        {user ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="ml-1 flex items-center gap-2 rounded-full p-0.5 outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Open profile menu"
              >
                <Avatar className="size-8">
                  <AvatarFallback>{getInitials(user.fullName)}</AvatarFallback>
                </Avatar>
                <span className="hidden pr-1 text-left lg:block">
                  <span className="block max-w-[140px] truncate text-sm font-medium leading-tight">
                    {user.fullName}
                  </span>
                  <span className="block text-[11px] leading-tight text-muted-foreground">
                    {user.role}
                  </span>
                </span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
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
        ) : null}
      </div>
    </header>
  );
}
