'use client';

import { useQuery } from '@tanstack/react-query';
import { alertsApi } from '@/services/alerts.api';
import { queryKeys } from '@/lib/query-keys';
import type { AlertsQuery } from '@/types/api';

export const ACTIVE_ALERTS_QUERY: AlertsQuery = {
  status: 'ACTIVE',
  page: 1,
  limit: 8,
  sortBy: 'createdAt',
  sortOrder: 'DESC',
};

export function useActiveAlerts(limit = 8) {
  const query: AlertsQuery = { ...ACTIVE_ALERTS_QUERY, limit };
  return useQuery({
    queryKey: [...queryKeys.alerts.list(query), 'poll'],
    queryFn: ({ signal }) => alertsApi.list(query, signal),
    refetchInterval: 30_000,
    staleTime: 15_000,
  });
}
