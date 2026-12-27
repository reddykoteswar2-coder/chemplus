import type { Metadata } from "next"
import type { ReactNode } from "react"

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } }

// Access is checked in each page and action, because layouts do not re-run on every navigation
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-neutral-950 text-white">{children}</div>
}
