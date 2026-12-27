import { unstable_cache } from "next/cache"
import { cache } from "react"
import type { Catalog } from "./schema"
import { buildSearchIndex } from "./search"
import { bundledCatalog, getStore, usesBlob } from "./store"

export const CATALOG_TAG = "catalog"

const readCached = unstable_cache(async () => (await getStore().read()).catalog, ["catalog"], {
  tags: [CATALOG_TAG],
  // Saves refresh this straight away. Blob is re-read hourly at most, because its free plan limits monthly reads.
  revalidate: usesBlob() ? 3600 : 300,
})

/** The catalog for public pages. Cached, refreshed on every admin save and on a timer. */
export const getCatalog = cache(async (): Promise<Catalog> => {
  try {
    return await readCached()
  } catch (error) {
    // A storage outage must not take the public site down
    console.error("Catalog read failed; using the copy built into the site:", error)
    return bundledCatalog()
  }
})

export async function getProduct(id: string) {
  return (await getCatalog()).products.find((product) => product.id === id)
}

export async function getImpurity(productId: string, impurityId: string) {
  const product = await getProduct(productId)
  const impurity = product?.impurities.find((item) => item.id === impurityId)
  return product && impurity ? { product, impurity } : undefined
}

export async function getSearchIndex() {
  return buildSearchIndex(await getCatalog())
}
