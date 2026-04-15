import React, { useState } from 'react';
import { useUsers } from '@/features/users/model/use-users.ts';
import { UsersTable } from '@/features/users/ui/users-table.tsx';
import { UserFormDialog } from '@/features/users/ui/user-form-dialog.tsx';
import { Button } from '@/shared/ui/button.tsx';
import { UserPlus } from 'lucide-react';

export function UsersPage(): React.ReactElement {
  const { users, loading, error, createUser, updateUser, deleteUser } = useUsers();
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Пользователи</h1>
        <Button onClick={() => setCreateOpen(true)}>
          <UserPlus className="h-4 w-4 mr-2" />
          Создать
        </Button>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex h-32 items-center justify-center text-muted-foreground">
          Загрузка...
        </div>
      ) : (
        <UsersTable users={users} onUpdate={updateUser} onDelete={deleteUser} />
      )}

      <UserFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSubmit={(payload) => createUser({ name: payload.name ?? '', email: payload.email ?? '' })}
      />
    </div>
  );
}
