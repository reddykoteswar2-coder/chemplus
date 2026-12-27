import type { Metadata } from "next"

/** Public address of the site. The bare domain redirects to www, so www is canonical. */
export const SITE_URL = "https://www.chempluspharma.com"
export const COMPANY_NAME = "ChemPlus Pharma Private Limited"

export const SHARE_IMAGE = { url: "/og-image.png?v=2", width: 1200, height: 630, alt: COMPANY_NAME }

/** Metadata for one page. Next.js replaces the layout's openGraph and twitter blocks whole, so the shared parts are repeated here. */
export function pageMetadata(title: string, description: string, path: string): Metadata {
  return {
    title,
    description,
    openGraph: { type: "website", locale: "en_IN", siteName: COMPANY_NAME, title, description, url: path, images: [SHARE_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [SHARE_IMAGE.url] },
  }
}
