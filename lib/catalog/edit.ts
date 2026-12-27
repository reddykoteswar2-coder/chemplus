import type { z } from "zod"
import { newInvalidCas } from "./checks"
import { catalogSchema, productSchema, type Catalog } from "./schema"

/** Pure catalog edits. Input is untrusted; a CatalogError message is safe to show to the admin. */
export class CatalogError extends Error {}

function parse<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input)
  if (result.success) return result.data
  const messages = result.error.issues.slice(0, 5).map((issue) => {
    const where = issue.path.map((part) => (typeof part === "number" ? part + 1 : String(part))).join(" › ")
    return where ? `${where}: ${issue.message}` : issue.message
  })
  throw new CatalogError(messages.join("\n"))
}

function finish(products: Catalog["products"]): Catalog {
  return parse(catalogSchema, {
    version: 1,
    updatedAt: new Date().toISOString(),
    products: [...products].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" })),
  })
}

/** Adds a product when originalId is null, otherwise replaces that product. */
export function upsertProduct(catalog: Catalog, originalId: string | null, input: unknown): Catalog {
  const product = parse(productSchema, input)
  if (originalId !== null && !catalog.products.some((p) => p.id === originalId)) {
    throw new CatalogError("This product no longer exists. Reload the page.")
  }
  if (product.id !== originalId && catalog.products.some((p) => p.id === product.id)) {
    throw new CatalogError(`A product with the ID "${product.id}" already exists`)
  }
  const invalid = newInvalidCas(product, catalog)
  if (invalid.length) throw new CatalogError(invalid.join("\n"))
  return finish(
    originalId === null
      ? [...catalog.products, product]
      : catalog.products.map((p) => (p.id === originalId ? product : p)),
  )
}

export function removeProduct(catalog: Catalog, id: string): Catalog {
  if (!catalog.products.some((p) => p.id === id)) {
    throw new CatalogError("This product no longer exists. Reload the page.")
  }
  return finish(catalog.products.filter((p) => p.id !== id))
}

export function replaceCatalog(current: Catalog, input: unknown): Catalog {
  const next = parse(catalogSchema, input)
  if (!next.products.length) throw new CatalogError("The file has no products, so it was not imported")
  const invalid = next.products.flatMap((product) => newInvalidCas(product, current))
  if (invalid.length) throw new CatalogError(invalid.slice(0, 5).join("\n"))
  return finish(next.products)
}

export interface ImportPreview {
  added: string[]
  changed: string[]
  removed: string[]
}

export function compareCatalogs(current: Catalog, next: Catalog): ImportPreview {
  // Re-parse so both sides have the same key order before comparing
  const byId = (catalog: Catalog) =>
    new Map(catalog.products.map((p) => [p.id, { name: p.name, json: JSON.stringify(productSchema.parse(p)) }]))
  const before = byId(current)
  const after = byId(next)
  return {
    added: [...after].filter(([id]) => !before.has(id)).map(([, p]) => p.name),
    changed: [...after].filter(([id, p]) => before.has(id) && before.get(id)!.json !== p.json).map(([, p]) => p.name),
    removed: [...before].filter(([id]) => !after.has(id)).map(([, p]) => p.name),
  }
}
