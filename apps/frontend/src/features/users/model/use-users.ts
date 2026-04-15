import { useState, useEffect, useCallback } from 'react';
import type { User, CreateUserPayload, UpdateUserPayload } from '@/entities/user/types.ts';
import { usersApi } from '../api/users-api.ts';

interface UseUsersReturn {
  users: User[];
  loading: boolean;
  error: string | null;
  createUser: (payload: CreateUserPayload) => Promise<void>;
  updateUser: (id: number, payload: UpdateUserPayload) => Promise<void>;
  deleteUser: (id: number) => Promise<void>;
}

export function useUsers(): UseUsersReturn {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await usersApi.getAll();
      setUsers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  const createUser = async (payload: CreateUserPayload): Promise<void> => {
    await usersApi.create(payload);
    await fetchUsers();
  };

  const updateUser = async (id: number, payload: UpdateUserPayload): Promise<void> => {
    await usersApi.update(id, payload);
    await fetchUsers();
  };

  const deleteUser = async (id: number): Promise<void> => {
    await usersApi.delete(id);
    await fetchUsers();
  };

  return { users, loading, error, createUser, updateUser, deleteUser };
}
