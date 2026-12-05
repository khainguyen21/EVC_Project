'use client'

import { usePathname } from 'next/navigation'
import Sidebar from '@/components/admin/Sidebar'
import styles from '@/components/admin/AdminShell.module.css'

// The login page lives under /admin but is seen signed out, so it gets the
// whole screen instead of the sidebar and the padded panel.
export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  if (pathname === '/admin/login') return <>{children}</>

  return (
    <div className={styles.shell}>
      <Sidebar />
      <main className={styles.main}>
        {/* The shift planner widens this; see admin/planner/page.tsx. */}
        <div className={`admin-content ${styles.content}`}>{children}</div>
      </main>
    </div>
  )
}
