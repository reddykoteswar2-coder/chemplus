import type { Catalog, CatalogItem } from "./schema"

export interface SearchEntry {
  key: string
  name: string
  parent: string
  casNo?: string
  molecularFormula?: string
  catNo?: string
  status: string
  href: string
  type: "main" | "impurity" | "related"
}

function toEntry(item: CatalogItem, parent: string, type: SearchEntry["type"], href: string): SearchEntry {
  return {
    key: href,
    name: item.name,
    parent,
    casNo: item.casNo,
    molecularFormula: item.molecularFormula,
    catNo: item.catNo,
    status: item.status,
    href,
    type,
  }
}

/** Flat list of everything a visitor can search for: products first, then impurities and related items. */
export function buildSearchIndex(catalog: Catalog): SearchEntry[] {
  const main = catalog.products.map((p) => toEntry(p, p.name, "main", `/products/${p.id}`))
  const children = catalog.products.flatMap((p) => [
    ...p.impurities.map((i) => toEntry(i, p.name, "impurity", `/products/${p.id}/${i.id}`)),
    ...p.related.map((r) => toEntry(r, p.name, "related", `/products/${p.id}#related-${r.id}`)),
  ])
  return [...main, ...children]
}

/** The one search used by the header dropdown, the products page and the API. */
export function searchIndex(index: SearchEntry[], query: string, limit = Infinity): SearchEntry[] {
  const term = query.trim().toLowerCase()
  if (!term) return []
  return index
    .filter((entry) =>
      [entry.name, entry.parent, entry.casNo, entry.molecularFormula, entry.catNo].some((value) =>
        value?.toLowerCase().includes(term),
      ),
    )
    .slice(0, limit)
}
