'use client';

import { useEffect, useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { usersApi } from '@/services/users.api';
import { queryKeys } from '@/lib/query-keys';
import { getErrorMessage } from '@/lib/errors';
import { ROLE_DESCRIPTIONS } from '@/lib/permissions';
import { USER_ROLES, type User, type UserRole } from '@/types/api';

function makeSchema(isEdit: boolean) {
  return z
    .object({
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
      role: z.enum(USER_ROLES),
      password: z.string().max(72, 'Password must be at most 72 characters'),
    })
    .superRefine((values, ctx) => {
      if (isEdit) return;
      if (!values.password) {
        ctx.addIssue({ code: 'custom', path: ['password'], message: 'Password is required' });
      } else if (values.password.length < 8) {
        ctx.addIssue({
          code: 'custom',
          path: ['password'],
          message: 'Password must be at least 8 characters',
        });
      } else if (!/^(?=.*[A-Za-z])(?=.*\d).+$/.test(values.password)) {
        ctx.addIssue({
          code: 'custom',
          path: ['password'],
          message: 'Password must contain at least one letter and one number',
        });
      }
    });
}

type FormValues = z.infer<ReturnType<typeof makeSchema>>;

export function UserFormDialog({
  open,
  onOpenChange,
  user,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
}) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(user);
  const schema = useMemo(() => makeSchema(isEdit), [isEdit]);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: '', email: '', role: 'VIEWER', password: '' },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      fullName: user?.fullName ?? '',
      email: user?.email ?? '',
      role: user?.role ?? 'VIEWER',
      password: '',
    });
  }, [open, user, reset]);

  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      const payload = {
        fullName: values.fullName.trim(),
        email: values.email.trim().toLowerCase(),
        role: values.role,
      };
      return user
        ? usersApi.update(user.id, payload)
        : usersApi.create({ ...payload, password: values.password });
    },
  });

  const onSubmit = async (values: FormValues) => {
    try {
      await mutation.mutateAsync(values);
      toast.success(user ? 'User updated' : 'User created');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.users.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.teams.all }),
      ]);
      onOpenChange(false);
    } catch (error) {
      const message = getErrorMessage(error, 'Unable to save user');
      setError('root', { message });
      toast.error(message);
    }
  };

  const selectedRole = watch('role');

  return (
    <Dialog open={open} onOpenChange={(next) => (!mutation.isPending ? onOpenChange(next) : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{user ? 'Edit user' : 'New user'}</DialogTitle>
          <DialogDescription>
            {user
              ? 'Update account details and role. Passwords can only be changed by the account owner.'
              : 'Create an account and assign the access level this person needs.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          {errors.root?.message ? (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {errors.root.message}
            </p>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="user-full-name">Full name</Label>
            <Input
              id="user-full-name"
              placeholder="Jane Doe"
              autoComplete="off"
              autoFocus
              aria-invalid={errors.fullName ? true : undefined}
              {...register('fullName')}
            />
            {errors.fullName ? (
              <p className="text-xs font-medium text-destructive">{errors.fullName.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="user-email">Email</Label>
            <Input
              id="user-email"
              type="email"
              placeholder="jane.doe@company.io"
              autoComplete="off"
              aria-invalid={errors.email ? true : undefined}
              {...register('email')}
            />
            {errors.email ? (
              <p className="text-xs font-medium text-destructive">{errors.email.message}</p>
            ) : null}
          </div>

          {!user ? (
            <div className="space-y-1.5">
              <Label htmlFor="user-password">Temporary password</Label>
              <Input
                id="user-password"
                type="password"
                placeholder="At least 8 characters"
                autoComplete="new-password"
                aria-invalid={errors.password ? true : undefined}
                {...register('password')}
              />
              {errors.password ? (
                <p className="text-xs font-medium text-destructive">{errors.password.message}</p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Minimum 8 characters with at least one letter and one number. Share it securely.
                </p>
              )}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="user-role">Role</Label>
            <Select value={selectedRole} onValueChange={(value) => setValue('role', value as UserRole, { shouldValidate: true })}>
              <SelectTrigger id="user-role">
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                {USER_ROLES.map((role) => (
                  <SelectItem key={role} value={role}>
                    {role}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">{ROLE_DESCRIPTIONS[selectedRole]}</p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="animate-spin" /> : null}
              {user ? 'Save changes' : 'Create user'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
