'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi } from '@/services/auth.api';
import { queryKeys } from '@/lib/query-keys';
import { getPermissions, type PermissionSet } from '@/lib/permissions';
import type { User, UserRole } from '@/types/api';

interface AuthContextValue {
  user: User | null;
  role: UserRole | undefined;
  permissions: PermissionSet;
  isLoading: boolean;
  isAuthenticated: boolean;
  setUser: (user: User | null) => void;
  logout: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const meQuery = useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: ({ signal }) => authApi.me(signal),
    retry: false,
    staleTime: 30_000,
  });

  const setUser = React.useCallback(
    (user: User | null) => {
      queryClient.setQueryData(queryKeys.auth.me, user ?? undefined);
      if (!user) {
        queryClient.removeQueries({ queryKey: queryKeys.auth.me });
      }
    },
    [queryClient],
  );

  const logout = React.useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    } finally {
      queryClient.clear();
      router.replace('/login');
    }
  }, [queryClient, router]);

  const handlingUnauthorized = React.useRef(false);

  React.useEffect(() => {
    const onUnauthorized = async () => {
      if (handlingUnauthorized.current) return;
      handlingUnauthorized.current = true;
      const path = window.location.pathname;
      const isAuthPage = path === '/login' || path === '/register';
      try {
        await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
      } catch {
        // still clear local state below
      }
      queryClient.removeQueries({ queryKey: queryKeys.auth.me });
      queryClient.clear();
      if (!isAuthPage) {
        const next = encodeURIComponent(window.location.pathname + window.location.search);
        router.replace(`/login?expired=1&next=${next}`);
      }
      window.setTimeout(() => {
        handlingUnauthorized.current = false;
      }, 1500);
    };
    window.addEventListener('cloudops:unauthorized', onUnauthorized);
    return () => window.removeEventListener('cloudops:unauthorized', onUnauthorized);
  }, [queryClient, router]);

  const user = meQuery.data ?? null;
  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      role: user?.role,
      permissions: getPermissions(user?.role),
      isLoading: meQuery.isLoading,
      isAuthenticated: Boolean(user),
      setUser,
      logout,
    }),
    [user, meQuery.isLoading, setUser, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
