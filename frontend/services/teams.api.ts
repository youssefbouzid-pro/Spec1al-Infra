import { apiRequest } from './api-client';
import type { Paginated, Team, TeamsQuery } from '@/types/api';

export interface CreateTeamInput {
  name: string;
  description?: string;
  memberIds?: number[];
}

export interface UpdateTeamInput {
  name?: string;
  description?: string;
}

export const teamsApi = {
  list: (query: TeamsQuery = {}, signal?: AbortSignal) =>
    apiRequest<Paginated<Team>>('/teams', { query, signal }),
  get: (id: number, signal?: AbortSignal) => apiRequest<Team>(`/teams/${id}`, { signal }),
  create: (input: CreateTeamInput) => apiRequest<Team>('/teams', { method: 'POST', body: input }),
  update: (id: number, input: UpdateTeamInput) =>
    apiRequest<Team>(`/teams/${id}`, { method: 'PATCH', body: input }),
  remove: (id: number) => apiRequest<void>(`/teams/${id}`, { method: 'DELETE' }),
  addMember: (teamId: number, userId: number) =>
    apiRequest<Team>(`/teams/${teamId}/members/${userId}`, { method: 'POST' }),
  removeMember: (teamId: number, userId: number) =>
    apiRequest<Team>(`/teams/${teamId}/members/${userId}`, { method: 'DELETE' }),
};
