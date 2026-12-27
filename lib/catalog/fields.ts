import type { CatalogItem } from "./schema"

export const NOT_AVAILABLE = "Not available"

/** Link to the contact form with the product already filled in. */
export function enquiryHref(item: CatalogItem) {
  const params = new URLSearchParams({ product: item.name })
  if (item.casNo) params.set("cas", item.casNo)
  if (item.catNo) params.set("cat", item.catNo)
  return `/contact?${params}#message-form`
}
