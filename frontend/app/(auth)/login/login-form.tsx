'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Eye, EyeOff, Loader2, LockKeyhole } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/providers/auth-provider';
import { sanitizeNextPath } from '@/lib/auth-redirect';
import type { User } from '@/types/api';

const schema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type FormValues = z.infer<typeof schema>;

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { user, isLoading, setUser } = useAuth();
  const [showPassword, setShowPassword] = useState(false);

  const next = sanitizeNextPath(searchParams.get('next'));
  const expired = searchParams.get('expired') === '1';

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  useEffect(() => {
    if (!isLoading && user) {
      router.replace(next);
    }
  }, [isLoading, user, next, router]);

  const onSubmit = async (values: FormValues) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(values),
        credentials: 'same-origin',
      });
      let payload: { user?: User; message?: string } = {};
      try {
        payload = (await response.json()) as { user?: User; message?: string };
      } catch {
        payload = {};
      }
      if (!response.ok || !payload.user) {
        setError('root', { message: payload.message || 'Unable to sign in. Please try again.' });
        return;
      }
      queryClient.clear();
      setUser(payload.user);
      toast.success(`Welcome back, ${payload.user.fullName.split(' ')[0]}`);
      router.replace(next);
    } catch {
      setError('root', {
        message: 'Unable to reach the server. Check your connection and try again.',
      });
    }
  };

  const rootError = errors.root?.message;

  return (
    <div>
      <div className="mb-6">
        <div className="mb-4 flex size-11 items-center justify-center rounded-xl border bg-card text-primary shadow-sm">
          <LockKeyhole className="size-5" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Sign in to your workspace to monitor infrastructure and respond to incidents.
        </p>
      </div>

      {expired && !rootError ? (
        <div
          role="status"
          className="mb-4 flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-3 text-sm text-amber-700 dark:text-amber-300"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>Your session expired. Please sign in again to continue.</span>
        </div>
      ) : null}

      {rootError ? (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{rootError}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor="email">Work email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? 'email-error' : undefined}
            className="h-10"
            {...register('email')}
          />
          {errors.email ? (
            <p id="email-error" className="text-xs font-medium text-destructive">
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <span className="text-xs text-muted-foreground" title="Contact an administrator to reset your password">
              Forgot password?
            </span>
          </div>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? 'password-error' : undefined}
              className="h-10 pr-10"
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((previous) => !previous)}
              className="absolute right-1.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {errors.password ? (
            <p id="password-error" className="text-xs font-medium text-destructive">
              {errors.password.message}
            </p>
          ) : null}
        </div>

        <Button type="submit" className="h-10 w-full" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="animate-spin" aria-hidden="true" />
              Signing in…
            </>
          ) : (
            'Sign in'
          )}
        </Button>
      </form>

      <div className="mt-6 rounded-lg border border-dashed bg-muted/30 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
        Password recovery is managed by your administrator in this release. If you are setting up
        a new workspace, create the first administrator account.
      </div>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        First-time setup?{' '}
        <Link href="/register" className="font-medium text-primary hover:underline">
          Create the initial admin account
        </Link>
      </p>
    </div>
  );
}
