import { httpClient } from '@/shared/api/http-client.ts';
import type { User, CreateUserPayload, UpdateUserPayload } from '@/entities/user/types.ts';

export const usersApi = {
  getAll: () => httpClient.get<User[]>('/users'),
  getById: (id: number) => httpClient.get<User>(`/users/${id}`),
  create: (payload: CreateUserPayload) => httpClient.post<User>('/users', payload),
  update: (id: number, payload: UpdateUserPayload) => httpClient.put<User>(`/users/${id}`, payload),
  delete: (id: number) => httpClient.delete(`/users/${id}`),
};
