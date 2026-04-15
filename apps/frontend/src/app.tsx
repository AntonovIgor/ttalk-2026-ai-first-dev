import React from 'react';
import { UsersPage } from './pages/users/users-page.tsx';

export function App(): React.ReactElement {
  return (
    <div className="min-h-screen bg-background">
      <UsersPage />
    </div>
  );
}
