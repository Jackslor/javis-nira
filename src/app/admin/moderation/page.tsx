import { redirect } from 'next/navigation'

import { listModerationFlags } from '@/actions/admin'
import AdminNav from '@/components/admin/AdminNav'
import CreateModerationFlagForm from '@/components/admin/CreateModerationFlagForm'
import ModerationFlagActions from '@/components/admin/ModerationFlagActions'
import SignOutButton from '@/components/auth/SignOutButton'

export const dynamic = 'force-dynamic'

const statusStyles: Record<string, string> = {
  open: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  resolved: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200',
  dismissed: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
}

const AdminModerationPage = async () => {
  const result = await listModerationFlags()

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

  const flags = result.data

  return (
    <div className="min-h-screen bg-zinc-50 px-6 py-16 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-zinc-500">
              Admin portal
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Moderation</h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Manual content flags — no automated moderation
            </p>
          </div>
          <SignOutButton />
        </div>

        <AdminNav current="/admin/moderation" />

        <CreateModerationFlagForm />

        <h2 className="mt-10 text-lg font-semibold">Open &amp; past flags</h2>
        {flags.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">No moderation flags yet.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {flags.map((flag) => (
              <li
                key={flag.id}
                className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold capitalize">{flag.targetType}</p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${statusStyles[flag.status] ?? ''}`}
                  >
                    {flag.status}
                  </span>
                </div>
                <p className="mt-2 text-sm">{flag.reason}</p>
                {flag.notes ? (
                  <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                    {flag.notes}
                  </p>
                ) : null}
                <p className="mt-2 font-mono text-xs text-zinc-500">
                  {flag.targetType} · {flag.targetId}
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  {new Date(flag.createdAt).toLocaleString()}
                </p>
                <ModerationFlagActions flagId={flag.id} status={flag.status} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export default AdminModerationPage
