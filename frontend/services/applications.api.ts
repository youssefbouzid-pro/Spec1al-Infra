import { apiRequest } from './api-client';
import type {
  Application,
  ApplicationStatus,
  ApplicationsQuery,
  Paginated,
} from '@/types/api';

export interface CreateApplicationInput {
  name: string;
  version: string;
  status?: ApplicationStatus;
  serverId: number;
  environmentId?: number;
}

export interface UpdateApplicationInput {
  name?: string;
  version?: string;
  status?: ApplicationStatus;
  serverId?: number;
  environmentId?: number | null;
}

export const applicationsApi = {
  list: (query: ApplicationsQuery = {}, signal?: AbortSignal) =>
    apiRequest<Paginated<Application>>('/applications', { query, signal }),
  get: (id: number, signal?: AbortSignal) =>
    apiRequest<Application>(`/applications/${id}`, { signal }),
  create: (input: CreateApplicationInput) =>
    apiRequest<Application>('/applications', { method: 'POST', body: input }),
  update: (id: number, input: UpdateApplicationInput) =>
    apiRequest<Application>(`/applications/${id}`, { method: 'PATCH', body: input }),
  remove: (id: number) => apiRequest<void>(`/applications/${id}`, { method: 'DELETE' }),
};
