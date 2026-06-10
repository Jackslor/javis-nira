import Link from 'next/link'

const links = [
  { href: '/admin/users', label: 'Users' },
  { href: '/admin/campaigns', label: 'Campaigns' },
  { href: '/admin/moderation', label: 'Moderation' },
] as const

type AdminNavProps = {
  current: (typeof links)[number]['href']
}

const AdminNav = ({ current }: AdminNavProps) => {
  return (
    <nav
      className="mt-6 flex flex-wrap gap-2"
      aria-label="Admin portal navigation"
    >
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={`rounded-lg px-4 py-2 text-sm font-semibold ${
            current === link.href
              ? 'bg-zinc-900 text-white dark:bg-zinc-50 dark:text-zinc-900'
              : 'border border-zinc-300 bg-white hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800'
          }`}
          aria-current={current === link.href ? 'page' : undefined}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  )
}

export default AdminNav
