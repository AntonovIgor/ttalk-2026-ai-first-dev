import React, { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/shared/ui/button.tsx';
import { UserFormDialog } from './user-form-dialog.tsx';
import { DeleteUserDialog } from './delete-user-dialog.tsx';
import type { User, UpdateUserPayload } from '@/entities/user/types.ts';

interface UsersTableProps {
  users: User[];
  onUpdate: (id: number, payload: UpdateUserPayload) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export function UsersTable({ users, onUpdate, onDelete }: UsersTableProps): React.ReactElement {
  const [editUser, setEditUser] = useState<User | null>(null);
  const [deleteUser, setDeleteUser] = useState<User | null>(null);

  return (
    <>
      <div className="rounded-md border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="h-12 px-4 text-left font-medium">ID</th>
              <th className="h-12 px-4 text-left font-medium">Имя</th>
              <th className="h-12 px-4 text-left font-medium">Email</th>
              <th className="h-12 px-4 text-left font-medium">Создан</th>
              <th className="h-12 px-4 text-right font-medium">Действия</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 && (
              <tr>
                <td colSpan={5} className="h-24 text-center text-muted-foreground">
                  Пользователи не найдены
                </td>
              </tr>
            )}
            {users.map((user) => (
              <tr key={user.id} className="border-b hover:bg-muted/50">
                <td className="px-4 py-3">{user.id}</td>
                <td className="px-4 py-3 font-medium">{user.name}</td>
                <td className="px-4 py-3">{user.email}</td>
                <td className="px-4 py-3 text-muted-foreground">
                  {new Date(user.createdAt).toLocaleDateString('ru-RU')}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-1">
                    <Button size="icon" variant="ghost" onClick={() => setEditUser(user)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => setDeleteUser(user)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <UserFormDialog
        open={editUser !== null}
        onOpenChange={(open) => { if (!open) setEditUser(null); }}
        user={editUser}
        onSubmit={(payload) => onUpdate(editUser!.id, payload as UpdateUserPayload)}
      />

      <DeleteUserDialog
        open={deleteUser !== null}
        onOpenChange={(open) => { if (!open) setDeleteUser(null); }}
        userName={deleteUser?.name ?? ''}
        onConfirm={() => onDelete(deleteUser!.id)}
      />
    </>
  );
}
