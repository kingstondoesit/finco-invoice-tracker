import 'server-only';

import { getKindeServerSession } from '@kinde-oss/kinde-auth-nextjs/server';
import { redirect } from 'next/navigation';

const databaseAdminPermission = 'manage:database';

export async function getDatabaseAccess(): Promise<'anonymous' | 'read' | 'admin'> {
  const session = getKindeServerSession();
  if (!(await session.isAuthenticated()) || !(await session.getUser())?.id) {
    return 'anonymous';
  }

  const permission = await session.getPermission(databaseAdminPermission);
  return permission?.isGranted === true ? 'admin' : 'read';
}

export async function requireDatabaseAdmin(): Promise<void> {
  const access = await getDatabaseAccess();
  if (access === 'anonymous') {
    redirect('/login');
  }
  if (access !== 'admin') {
    redirect('/dashboard?access=admin-required');
  }
}
