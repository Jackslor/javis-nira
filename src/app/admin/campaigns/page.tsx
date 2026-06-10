import { redirect } from 'next/navigation'

import { listAdminApplications, listAdminCampaigns } from '@/actions/admin'
import AdminNav from '@/components/admin/AdminNav'
import SignOutButton from '@/components/auth/SignOutButton'

export const dynamic = 'force-dynamic'

const AdminCampaignsPage = async () => {
  const [campaignsResult, applicationsResult] = await Promise.all([
    listAdminCampaigns(),
    listAdminApplications(),
  ])

  if (campaignsResult.error === 'You must be signed in') {
    redirect('/login')
  }

  if (campaignsResult.error === 'You do not have access to this area') {
    redirect('/login')
  }

  if (campaignsResult.error || !campaignsResult.data) {
    return (
      <div className="min-h-screen bg-zinc-50 px-6 py-16 dark:bg-zinc-950">
        <p className="text-center text-red-600" role="alert">
          {campaignsResult.error ?? 'Something went wrong'}
        </p>
      </div>
    )
  }

  const campaigns = campaignsResult.data
  const applications = applicationsResult.data ?? []

  return (
    <div className="min-h-screen bg-zinc-50 px-6 py-16 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-zinc-500">
              Admin portal
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Campaigns</h1>
          </div>
          <SignOutButton />
        </div>

        <AdminNav current="/admin/campaigns" />

        <h2 className="mt-8 text-lg font-semibold">All campaigns</h2>
        <div className="mt-4 overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-zinc-200 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Brand</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Created</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-zinc-500">
                    No campaigns found.
                  </td>
                </tr>
              ) : (
                campaigns.map((campaign) => (
                  <tr
                    key={campaign.id}
                    className="border-b border-zinc-100 last:border-0 dark:border-zinc-800"
                  >
                    <td className="px-4 py-3 font-medium">{campaign.name}</td>
                    <td className="px-4 py-3">{campaign.brandName}</td>
                    <td className="px-4 py-3 capitalize">{campaign.status}</td>
                    <td className="px-4 py-3 text-zinc-500">
                      {new Date(campaign.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <h2 className="mt-10 text-lg font-semibold">Recent applications</h2>
        <div className="mt-4 overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-zinc-200 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3 font-semibold">Campaign</th>
                <th className="px-4 py-3 font-semibold">Creator</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Applied</th>
              </tr>
            </thead>
            <tbody>
              {applications.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-zinc-500">
                    No applications yet.
                  </td>
                </tr>
              ) : (
                applications.map((application) => (
                  <tr
                    key={application.id}
                    className="border-b border-zinc-100 last:border-0 dark:border-zinc-800"
                  >
                    <td className="px-4 py-3">{application.campaignName}</td>
                    <td className="px-4 py-3">{application.creatorName ?? '—'}</td>
                    <td className="px-4 py-3 capitalize">{application.status}</td>
                    <td className="px-4 py-3 text-zinc-500">
                      {new Date(application.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default AdminCampaignsPage
