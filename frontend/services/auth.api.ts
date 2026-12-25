import { apiRequest } from './api-client';
import type { User } from '@/types/api';

export interface UpdateProfileInput {
  fullName?: string;
  email?: string;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export const authApi = {
  me: (signal?: AbortSignal) => apiRequest<User>('/auth/me', { signal }),
  updateProfile: (input: UpdateProfileInput) =>
    apiRequest<User>('/auth/me', { method: 'PATCH', body: input }),
  changePassword: (input: ChangePasswordInput) =>
    apiRequest<void>('/auth/change-password', { method: 'POST', body: input }),
};
