import { apiRequest } from './api-client';
import type {
  Alert,
  AlertRule,
  AlertsQuery,
  AlertRulesQuery,
  AlertSeverity,
  MetricType,
  Paginated,
} from '@/types/api';

export interface CreateAlertRuleInput {
  metricType: MetricType;
  threshold: number;
  severity?: AlertSeverity;
  enabled?: boolean;
  serverId: number;
}

export interface UpdateAlertRuleInput {
  metricType?: MetricType;
  threshold?: number;
  severity?: AlertSeverity;
  enabled?: boolean;
  serverId?: number;
}

export const alertRulesApi = {
  list: (query: AlertRulesQuery = {}, signal?: AbortSignal) =>
    apiRequest<Paginated<AlertRule>>('/alert-rules', { query, signal }),
  get: (id: number, signal?: AbortSignal) =>
    apiRequest<AlertRule>(`/alert-rules/${id}`, { signal }),
  create: (input: CreateAlertRuleInput) =>
    apiRequest<AlertRule>('/alert-rules', { method: 'POST', body: input }),
  update: (id: number, input: UpdateAlertRuleInput) =>
    apiRequest<AlertRule>(`/alert-rules/${id}`, { method: 'PATCH', body: input }),
  remove: (id: number) => apiRequest<void>(`/alert-rules/${id}`, { method: 'DELETE' }),
};

export const alertsApi = {
  list: (query: AlertsQuery = {}, signal?: AbortSignal) =>
    apiRequest<Paginated<Alert>>('/alerts', { query, signal }),
  history: (query: AlertsQuery = {}, signal?: AbortSignal) =>
    apiRequest<Paginated<Alert>>('/alerts/history', { query, signal }),
  get: (id: number, signal?: AbortSignal) => apiRequest<Alert>(`/alerts/${id}`, { signal }),
  acknowledge: (id: number) =>
    apiRequest<Alert>(`/alerts/${id}/acknowledge`, { method: 'POST' }),
  resolve: (id: number) => apiRequest<Alert>(`/alerts/${id}/resolve`, { method: 'POST' }),
};
