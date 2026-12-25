import { apiRequest } from './api-client';
import type { Paginated, Server, ServersQuery, ServerStatus } from '@/types/api';

export interface CreateServerInput {
  name: string;
  provider: string;
  region: string;
  cpu: number;
  ram: number;
  storage: number;
  ip: string;
  hostname?: string;
  publicIp?: string;
  privateIp?: string;
  sshPort?: number;
  projectId: number;
  status?: ServerStatus;
}

export type UpdateServerInput = Partial<CreateServerInput>;

export const serversApi = {
  list: (query: ServersQuery = {}, signal?: AbortSignal) =>
    apiRequest<Paginated<Server>>('/servers', { query, signal }),
  get: (id: number, signal?: AbortSignal) => apiRequest<Server>(`/servers/${id}`, { signal }),
  create: (input: CreateServerInput) =>
    apiRequest<Server>('/servers', { method: 'POST', body: input }),
  update: (id: number, input: UpdateServerInput) =>
    apiRequest<Server>(`/servers/${id}`, { method: 'PATCH', body: input }),
  remove: (id: number) => apiRequest<void>(`/servers/${id}`, { method: 'DELETE' }),
};
