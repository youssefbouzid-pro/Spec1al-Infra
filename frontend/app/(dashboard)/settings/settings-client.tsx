'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTheme } from 'next-themes';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Monitor,
  Moon,
  MoreHorizontal,
  Palette,
  Pencil,
  Search,
  ShieldCheck,
  Sun,
  Trash2,
  UserPlus,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { TableSkeleton } from '@/components/shared/loading-skeletons';
import { TablePagination } from '@/components/shared/table-pagination';
import { RoleBadge } from '@/components/shared/status-badges';
import { UserFormDialog } from '@/components/settings/user-form-dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/providers/auth-provider';
import { authApi } from '@/services/auth.api';
import { usersApi } from '@/services/users.api';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { queryKeys } from '@/lib/query-keys';
import { formatDate, getInitials, humanizeEnum } from '@/lib/format';
import { getErrorMessage } from '@/lib/errors';
import { ROLE_DESCRIPTIONS } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { USER_ROLES, type User, type UserRole } from '@/types/api';

export type SettingsTab = 'profile' | 'security' | 'appearance' | 'users';

const profileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(150, 'Full name is too long'),
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .email('Enter a valid email address')
    .max(255, 'Email is too long'),
});

type ProfileValues = z.infer<typeof profileSchema>;

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password').max(72, 'Password is too long'),
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(72, 'Password must be at most 72 characters')
      .regex(/^(?=.*[A-Za-z])(?=.*\d).+$/, 'Password must contain at least one letter and one number'),
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type PasswordValues = z.infer<typeof passwordSchema>;

function ProfileSection() {
  const { user, setUser, role } = useAuth();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { fullName: user?.fullName ?? '', email: user?.email ?? '' },
  });

  useEffect(() => {
    if (user) reset({ fullName: user.fullName, email: user.email });
  }, [user, reset]);

  const mutation = useMutation({
    mutationFn: (values: ProfileValues) =>
      authApi.updateProfile({ fullName: values.fullName.trim(), email: values.email.trim().toLowerCase() }),
    onSuccess: (updated) => {
      setUser(updated);
      toast.success('Profile updated');
      reset({ fullName: updated.fullName, email: updated.email });
    },
  });

  const onSubmit = async (values: ProfileValues) => {
    try {
      await mutation.mutateAsync(values);
    } catch (error) {
      const message = getErrorMessage(error, 'Unable to update profile');
      setError('root', { message });
      toast.error(message);
    }
  };

  if (!user) return <Skeleton className="h-72 w-full max-w-2xl rounded-xl" />;

  return (
    <div className="surface-card max-w-2xl p-5 sm:p-6">
      <div className="border-b pb-4">
        <h2 className="text-base font-semibold">Profile information</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Update the name and email address associated with your account.
        </p>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-4">
        {errors.root?.message ? (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {errors.root.message}
          </p>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="profile-full-name">Full name</Label>
            <Input
              id="profile-full-name"
              autoComplete="name"
              aria-invalid={errors.fullName ? true : undefined}
              {...register('fullName')}
            />
            {errors.fullName ? (
              <p className="text-xs font-medium text-destructive">{errors.fullName.message}</p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profile-email">Email</Label>
            <Input
              id="profile-email"
              type="email"
              autoComplete="email"
              aria-invalid={errors.email ? true : undefined}
              {...register('email')}
            />
            {errors.email ? (
              <p className="text-xs font-medium text-destructive">{errors.email.message}</p>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3 rounded-lg border bg-muted/20 px-4 py-3 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Role</span>
            <RoleBadge role={user.role} />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Member since</span>
            <span className="font-medium">{formatDate(user.createdAt)}</span>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">{role ? ROLE_DESCRIPTIONS[role] : null}</p>
        <div className="flex justify-end gap-2 pt-1">
          <Button
            type="button"
            variant="outline"
            disabled={!isDirty || mutation.isPending}
            onClick={() => reset({ fullName: user.fullName, email: user.email })}
          >
            Discard
          </Button>
          <Button type="submit" disabled={mutation.isPending || !isDirty}>
            {mutation.isPending ? <Loader2 className="animate-spin" /> : null}
            Save profile
          </Button>
        </div>
      </form>
    </div>
  );
}

function SecuritySection() {
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const mutation = useMutation({
    mutationFn: (values: PasswordValues) =>
      authApi.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }),
    onSuccess: () => {
      toast.success('Password changed');
      reset();
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
    },
  });

  const onSubmit = async (values: PasswordValues) => {
    try {
      await mutation.mutateAsync(values);
    } catch (error) {
      const message = getErrorMessage(error, 'Unable to change password');
      setError('root', { message });
      toast.error(message);
    }
  };

  const fields = [
    {
      id: 'current-password',
      label: 'Current password',
      autoComplete: 'current-password',
      name: 'currentPassword' as const,
      show: showCurrent,
      toggle: () => setShowCurrent((value) => !value),
      error: errors.currentPassword?.message,
    },
    {
      id: 'new-password',
      label: 'New password',
      autoComplete: 'new-password',
      name: 'newPassword' as const,
      show: showNew,
      toggle: () => setShowNew((value) => !value),
      error: errors.newPassword?.message,
    },
    {
      id: 'confirm-password',
      label: 'Confirm new password',
      autoComplete: 'new-password',
      name: 'confirmPassword' as const,
      show: showConfirm,
      toggle: () => setShowConfirm((value) => !value),
      error: errors.confirmPassword?.message,
    },
  ];

  return (
    <div className="surface-card max-w-2xl p-5 sm:p-6">
      <div className="border-b pb-4">
        <h2 className="text-base font-semibold">Change password</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Use at least 8 characters including a letter and a number. You will stay signed in on this browser.
        </p>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-4">
        {errors.root?.message ? (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {errors.root.message}
          </p>
        ) : null}
        {fields.map((field) => (
          <div key={field.id} className="space-y-1.5">
            <Label htmlFor={field.id}>{field.label}</Label>
            <div className="relative">
              <Input
                id={field.id}
                type={field.show ? 'text' : 'password'}
                autoComplete={field.autoComplete}
                className="pr-10"
                aria-invalid={field.error ? true : undefined}
                {...register(field.name)}
              />
              <button
                type="button"
                onClick={field.toggle}
                className="absolute right-1 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={field.show ? `Hide ${field.label.toLowerCase()}` : `Show ${field.label.toLowerCase()}`}
              >
                {field.show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {field.error ? (
              <p className="text-xs font-medium text-destructive">{field.error}</p>
            ) : null}
          </div>
        ))}
        <div className="flex justify-end pt-1">
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? <Loader2 className="animate-spin" /> : <KeyRound />}
            Update password
          </Button>
        </div>
      </form>
    </div>
  );
}

const THEME_OPTIONS = [
  {
    value: 'light',
    label: 'Light',
    description: 'Bright surfaces for well-lit environments.',
    icon: Sun,
    previewClass: 'bg-slate-100',
    previewPanelClass: 'bg-white border-slate-200',
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Low-glare panels for operations and monitoring.',
    icon: Moon,
    previewClass: 'bg-slate-950',
    previewPanelClass: 'bg-slate-900 border-slate-700',
  },
  {
    value: 'system',
    label: 'System',
    description: 'Follow your operating system appearance setting.',
    icon: Monitor,
    previewClass: 'bg-gradient-to-br from-slate-100 via-slate-100 to-slate-950',
    previewPanelClass: 'bg-gradient-to-br from-white to-slate-800 border-slate-300',
  },
] as const;

function AppearanceSection() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="max-w-3xl space-y-4">
      <div className="surface-card p-5 sm:p-6">
        <div className="border-b pb-4">
          <h2 className="text-base font-semibold">Appearance</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose how Spec1al-Infra looks on this browser. The preference is stored locally and applied instantly.
          </p>
        </div>
        <div role="radiogroup" aria-label="Theme" className="mt-5 grid gap-3 sm:grid-cols-3">
          {THEME_OPTIONS.map((option) => {
            const Icon = option.icon;
            const active = mounted && theme === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setTheme(option.value)}
                className={cn(
                  'group rounded-xl border bg-card p-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                  active ? 'border-primary shadow-sm ring-1 ring-primary' : 'hover:border-border hover:shadow-sm',
                )}
              >
                <div className={cn('relative h-24 overflow-hidden rounded-lg border', option.previewClass)}>
                  <div className="absolute inset-x-2 top-2 h-3 rounded-sm bg-indigo-500/80" />
                  <div className={cn('absolute inset-x-2 bottom-2 top-7 rounded-md border p-2 shadow-sm', option.previewPanelClass)}>
                    <div className="h-2 w-2/3 rounded-full bg-slate-400/50" />
                    <div className="mt-1.5 h-2 w-1/2 rounded-full bg-slate-400/30" />
                    <div className="mt-1.5 h-2 w-3/4 rounded-full bg-slate-400/30" />
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <Icon className="size-4 text-muted-foreground" />
                    {option.label}
                  </span>
                  {active ? (
                    <span className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Check className="size-3" />
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{option.description}</p>
              </button>
            );
          })}
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          {mounted
            ? `Active appearance: ${humanizeEnum((theme === 'system' ? resolvedTheme : theme) ?? 'light')}${theme === 'system' ? ' (following system)' : ''}`
            : 'Loading theme preference…'}
        </p>
      </div>
    </div>
  );
}

function UserActionsMenu({
  user,
  isSelf,
  onEdit,
  onDelete,
}: {
  user: User;
  isSelf: boolean;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${user.fullName}`}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem onSelect={() => onEdit(user)}>
          <Pencil />
          Edit user
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={isSelf}
          onSelect={() => {
            if (!isSelf) onDelete(user);
          }}
          className={cn(!isSelf && 'text-destructive focus:bg-destructive/10 focus:text-destructive')}
        >
          <Trash2 />
          {isSelf ? 'Cannot delete yourself' : 'Delete user'}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UsersSection({ currentUser }: { currentUser: User }) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'ALL'>('ALL');
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [deleting, setDeleting] = useState<User | null>(null);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, roleFilter]);

  const query = {
    page,
    limit: 8,
    search: debouncedSearch || undefined,
    role: roleFilter !== 'ALL' ? roleFilter : undefined,
    sortBy: 'createdAt',
    sortOrder: 'DESC' as const,
  };

  const usersQuery = useQuery({
    queryKey: queryKeys.users.list(query),
    queryFn: ({ signal }) => usersApi.list(query, signal),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => usersApi.remove(id),
    onSuccess: async () => {
      toast.success('User deleted');
      setDeleting(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.users.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.teams.all }),
      ]);
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Unable to delete user')),
  });

  const users = usersQuery.data?.data ?? [];
  const meta = usersQuery.data?.meta;
  const hasFilters = Boolean(debouncedSearch) || roleFilter !== 'ALL';

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-base font-semibold">User accounts</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Create accounts and assign roles. Role changes apply on the user&apos;s next request.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <UserPlus />
          New user
        </Button>
      </div>

      <div className="surface-card flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or email…"
            className="pl-9"
            aria-label="Search users"
          />
        </div>
        <Select value={roleFilter} onValueChange={(value) => setRoleFilter(value as UserRole | 'ALL')}>
          <SelectTrigger className="w-full sm:w-44" aria-label="Filter by role">
            <SelectValue placeholder="All roles" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All roles</SelectItem>
            {USER_ROLES.map((role) => (
              <SelectItem key={role} value={role}>
                {role}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hasFilters ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch('');
              setRoleFilter('ALL');
            }}
          >
            Clear
          </Button>
        ) : null}
      </div>

      {usersQuery.isLoading ? (
        <TableSkeleton rows={5} columns={4} />
      ) : usersQuery.isError ? (
        <ErrorState error={usersQuery.error} onRetry={() => void usersQuery.refetch()} />
      ) : users.length === 0 ? (
        <div className="surface-card p-5">
          <EmptyState
            icon={UsersRound}
            title={hasFilters ? 'No users match your filters' : 'No users found'}
            description={
              hasFilters
                ? 'Try a different name, email or role filter.'
                : 'Create a user account to give a teammate access to Spec1al-Infra.'
            }
            action={
              hasFilters ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setRoleFilter('ALL');
                  }}
                >
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="surface-card overflow-hidden">
          <ul className="divide-y xl:hidden">
            {users.map((user) => {
              const isSelf = user.id === currentUser.id;
              return (
                <li key={user.id} className="flex items-start gap-3 px-4 py-4">
                  <Avatar className="size-9 shrink-0">
                    <AvatarFallback>{getInitials(user.fullName)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-1.5 font-medium text-foreground">
                          {user.fullName}
                          {isSelf ? (
                            <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                              You
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-0.5 break-all text-xs text-muted-foreground">{user.email}</p>
                      </div>
                      <UserActionsMenu
                        user={user}
                        isSelf={isSelf}
                        onEdit={(item) => {
                          setEditing(item);
                          setFormOpen(true);
                        }}
                        onDelete={setDeleting}
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <RoleBadge role={user.role} />
                      <span className="text-xs text-muted-foreground">Joined {formatDate(user.createdAt)}</span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="hidden xl:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="w-14 pr-4 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => {
                  const isSelf = user.id === currentUser.id;
                  return (
                    <TableRow key={user.id}>
                      <TableCell className="pl-4">
                        <div className="flex items-center gap-3">
                          <Avatar className="size-9">
                            <AvatarFallback>{getInitials(user.fullName)}</AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-1.5 font-medium text-foreground">
                              {user.fullName}
                              {isSelf ? (
                                <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                                  You
                                </span>
                              ) : null}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <RoleBadge role={user.role} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {formatDate(user.createdAt)}
                      </TableCell>
                      <TableCell className="pr-4 text-right">
                        <UserActionsMenu
                          user={user}
                          isSelf={isSelf}
                          onEdit={(item) => {
                            setEditing(item);
                            setFormOpen(true);
                          }}
                          onDelete={setDeleting}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <TablePagination meta={meta} onPageChange={setPage} itemLabel="users" />
        </div>
      )}

      <UserFormDialog open={formOpen} onOpenChange={setFormOpen} user={editing} />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => (!open ? setDeleting(null) : undefined)}
        title="Delete user?"
        description={
          <>
            <strong>{deleting?.fullName}</strong> ({deleting?.email}) will permanently lose access to
            Spec1al-Infra. They will be removed from teams they belong to.
          </>
        }
        confirmLabel="Delete user"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting.id);
        }}
      />
    </div>
  );
}

export function SettingsClient({ initialTab }: { initialTab: SettingsTab }) {
  const router = useRouter();
  const { user, permissions, isLoading } = useAuth();
  const [tab, setTab] = useState<SettingsTab>(initialTab);

  const handleTabChange = (next: string) => {
    const nextTab = next as SettingsTab;
    setTab(nextTab);
    router.replace(`/settings?tab=${nextTab}`, { scroll: false });
  };

  const showUsers = permissions.manageUsers;

  if (isLoading || !user) {
    return (
      <div className="page-container">
        <PageHeader title="Settings" description="Manage your account and workspace access." />
        <Skeleton className="h-10 w-full max-w-xl rounded-lg" />
        <Skeleton className="h-72 w-full max-w-2xl rounded-xl" />
      </div>
    );
  }

  if (tab === 'users' && !showUsers) {
    return (
      <div className="page-container">
        <PageHeader
          title="Settings"
          description="Manage your account and workspace access."
          actions={
            <Button variant="outline" onClick={() => handleTabChange('profile')}>
              Back to profile
            </Button>
          }
        />
        <div className="surface-card p-5">
          <EmptyState
            icon={Lock}
            title="Administrator access required"
            description="Only administrators can manage user accounts. Your profile, security and appearance settings remain available."
            action={
              <Button variant="outline" onClick={() => handleTabChange('profile')}>
                Open profile settings
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <PageHeader
        title="Settings"
        description="Manage your profile, password, appearance and workspace user accounts."
      />

      <Tabs value={tab} onValueChange={handleTabChange} className="space-y-4">
        <TabsList className="grid h-auto w-full grid-flow-col auto-cols-fr gap-1 p-1 sm:inline-flex sm:h-9 sm:w-auto">
          <TabsTrigger value="profile" className="py-1.5">
            <UserRound className="size-4" aria-hidden="true" />
            Profile
          </TabsTrigger>
          <TabsTrigger value="security" className="py-1.5">
            <KeyRound className="size-4" aria-hidden="true" />
            Security
          </TabsTrigger>
          <TabsTrigger value="appearance" className="py-1.5">
            <Palette className="size-4" aria-hidden="true" />
            Appearance
          </TabsTrigger>
          {showUsers ? (
            <TabsTrigger value="users" className="py-1.5">
              <ShieldCheck className="size-4" aria-hidden="true" />
              Users
            </TabsTrigger>
          ) : null}
        </TabsList>

        <TabsContent value="profile">
          <ProfileSection />
        </TabsContent>
        <TabsContent value="security">
          <SecuritySection />
        </TabsContent>
        <TabsContent value="appearance">
          <AppearanceSection />
        </TabsContent>
        {showUsers ? (
          <TabsContent value="users">
            <UsersSection currentUser={user} />
          </TabsContent>
        ) : null}
      </Tabs>
    </div>
  );
}
