import { apiRequest } from './api-client';
import type { Paginated, User, UserRole, UsersQuery } from '@/types/api';

export interface CreateUserInput {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
}

export interface UpdateUserInput {
  email?: string;
  fullName?: string;
  role?: UserRole;
}

export const usersApi = {
  list: (query: UsersQuery = {}, signal?: AbortSignal) =>
    apiRequest<Paginated<User>>('/users', { query, signal }),
  get: (id: number, signal?: AbortSignal) => apiRequest<User>(`/users/${id}`, { signal }),
  create: (input: CreateUserInput) => apiRequest<User>('/users', { method: 'POST', body: input }),
  update: (id: number, input: UpdateUserInput) =>
    apiRequest<User>(`/users/${id}`, { method: 'PATCH', body: input }),
  remove: (id: number) => apiRequest<void>(`/users/${id}`, { method: 'DELETE' }),
};
