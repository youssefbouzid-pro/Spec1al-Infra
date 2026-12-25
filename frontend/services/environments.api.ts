import { apiRequest } from './api-client';
import type {
  Environment,
  EnvironmentType,
  EnvironmentsQuery,
  Paginated,
} from '@/types/api';

export interface CreateEnvironmentInput {
  name: string;
  type: EnvironmentType;
  projectId: number;
}

export interface UpdateEnvironmentInput {
  name?: string;
  type?: EnvironmentType;
}

export const environmentsApi = {
  list: (query: EnvironmentsQuery = {}, signal?: AbortSignal) =>
    apiRequest<Paginated<Environment>>('/environments', { query, signal }),
  get: (id: number, signal?: AbortSignal) =>
    apiRequest<Environment>(`/environments/${id}`, { signal }),
  create: (input: CreateEnvironmentInput) =>
    apiRequest<Environment>('/environments', { method: 'POST', body: input }),
  update: (id: number, input: UpdateEnvironmentInput) =>
    apiRequest<Environment>(`/environments/${id}`, { method: 'PATCH', body: input }),
  remove: (id: number) => apiRequest<void>(`/environments/${id}`, { method: 'DELETE' }),
};
