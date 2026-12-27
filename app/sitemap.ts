import type { MetadataRoute } from "next"
import { getCatalog } from "@/lib/catalog"
import { SITE_URL } from "@/lib/site"

export const revalidate = 300

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const catalog = await getCatalog()
  const pages = ["", "/about", "/products", "/services", "/contact"]
  const products = catalog.products.flatMap((product) => [
    `/products/${product.id}`,
    ...product.impurities.map((item) => `/products/${product.id}/${item.id}`),
  ])
  return [
    ...pages.map((path) => ({ url: `${SITE_URL}${path}` })),
    ...products.map((path) => ({ url: `${SITE_URL}${path}`, lastModified: catalog.updatedAt })),
  ]
}
