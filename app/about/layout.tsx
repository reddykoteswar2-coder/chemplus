import type { Metadata } from "next"
import type { ReactNode } from "react"

export const metadata: Metadata = {
  title: "About Us",
  description: "About ChemPlus Pharma Private Limited, a Hyderabad supplier of pharmaceutical reference standards, APIs and impurities.",
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
