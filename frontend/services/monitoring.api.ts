import { apiRequest } from './api-client';
import type {
  HistoryPoint,
  HistoryQuery,
  Metric,
  MetricsQuery,
  Paginated,
  ProcessSampleResult,
} from '@/types/api';

export type HistoryMetricType = 'cpu' | 'ram' | 'availability';

export const monitoringApi = {
  latest: (serverId: number, signal?: AbortSignal) =>
    apiRequest<Metric>(`/monitoring/servers/${serverId}/latest`, { signal }),
  metrics: (serverId: number, query: MetricsQuery = {}, signal?: AbortSignal) =>
    apiRequest<Paginated<Metric>>(`/monitoring/servers/${serverId}/metrics`, {
      query,
      signal,
    }),
  history: (
    serverId: number,
    type: HistoryMetricType,
    query: HistoryQuery = {},
    signal?: AbortSignal,
  ) =>
    apiRequest<HistoryPoint[]>(`/monitoring/servers/${serverId}/history/${type}`, {
      query,
      signal,
    }),
  collectNow: (serverId: number) =>
    apiRequest<ProcessSampleResult>(`/monitoring/servers/${serverId}/collect`, {
      method: 'POST',
    }),
};
