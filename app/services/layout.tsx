import type { Metadata } from "next"
import type { ReactNode } from "react"

export const metadata: Metadata = {
  title: "Services",
  description: "Custom synthesis, reference standards, impurities and analytical services from ChemPlus Pharma.",
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
