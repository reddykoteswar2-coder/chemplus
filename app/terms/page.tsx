import type { Metadata } from "next"
import { LegalPlaceholder } from "@/components/legal-placeholder"

export const metadata: Metadata = { title: "Terms of Service", robots: { index: false } }

// TODO: replace the placeholder with the approved text, then remove the robots setting above
export default function Page() {
  return <LegalPlaceholder title="Terms of Service" />
}
