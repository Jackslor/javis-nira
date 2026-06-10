import { redirect } from 'next/navigation'

import { listAdminUsers } from '@/actions/admin'
import AdminNav from '@/components/admin/AdminNav'
import SignOutButton from '@/components/auth/SignOutButton'

export const dynamic = 'force-dynamic'

const AdminUsersPage = async () => {
  const result = await listAdminUsers()

  if (result.error === 'You must be signed in') {
    redirect('/login')
  }

  if (result.error === 'You do not have access to this area') {
    redirect('/login')
  }

  if (result.error || !result.data) {
    return (
      <div className="min-h-screen bg-zinc-50 px-6 py-16 dark:bg-zinc-950">
        <p className="text-center text-red-600" role="alert">
          {result.error ?? 'Something went wrong'}
        </p>
      </div>
    )
  }

  const users = result.data

  return (
    <div className="min-h-screen bg-zinc-50 px-6 py-16 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-zinc-500">
              Admin portal
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Users</h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Read-only user directory for internal support
            </p>
          </div>
          <SignOutButton />
        </div>

        <AdminNav current="/admin/users" />

        <div className="mt-8 overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-zinc-200 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr
                  key={user.id}
                  className="border-b border-zinc-100 last:border-0 dark:border-zinc-800"
                >
                  <td className="px-4 py-3">{user.fullName ?? '—'}</td>
                  <td className="px-4 py-3">{user.email}</td>
                  <td className="px-4 py-3 capitalize">{user.role.replace('_', ' ')}</td>
                  <td className="px-4 py-3 text-zinc-500">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default AdminUsersPage
