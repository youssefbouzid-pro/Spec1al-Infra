import { apiRequest } from './api-client';
import type { Paginated, Project, ProjectsQuery } from '@/types/api';

export interface CreateProjectInput {
  name: string;
  description?: string;
  teamId: number;
}

export interface UpdateProjectInput {
  name?: string;
  description?: string;
  teamId?: number;
}

export const projectsApi = {
  list: (query: ProjectsQuery = {}, signal?: AbortSignal) =>
    apiRequest<Paginated<Project>>('/projects', { query, signal }),
  get: (id: number, signal?: AbortSignal) => apiRequest<Project>(`/projects/${id}`, { signal }),
  create: (input: CreateProjectInput) =>
    apiRequest<Project>('/projects', { method: 'POST', body: input }),
  update: (id: number, input: UpdateProjectInput) =>
    apiRequest<Project>(`/projects/${id}`, { method: 'PATCH', body: input }),
  remove: (id: number) => apiRequest<void>(`/projects/${id}`, { method: 'DELETE' }),
};
