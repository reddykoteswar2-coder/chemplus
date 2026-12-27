import type { Metadata } from "next"
import type { ReactNode } from "react"

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact ChemPlus Pharma in Hyderabad for product enquiries and quotes.",
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
