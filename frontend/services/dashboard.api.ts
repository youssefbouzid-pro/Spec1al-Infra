import { apiRequest } from './api-client';
import type { DashboardSummary, DashboardTrends, TrendsQuery } from '@/types/api';

export const dashboardApi = {
  summary: (signal?: AbortSignal) =>
    apiRequest<DashboardSummary>('/dashboard/summary', { signal }),
  trends: (query: TrendsQuery = {}, signal?: AbortSignal) =>
    apiRequest<DashboardTrends>('/dashboard/trends', { query, signal }),
};
