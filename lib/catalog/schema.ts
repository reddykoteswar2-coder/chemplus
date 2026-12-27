import { z } from "zod"

/** Single source of truth for the shape of data/products.json. */

export const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Optional text: trimmed, and dropped entirely when empty. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Must be ${max} characters or fewer`)
    .transform((value) => value || undefined)
    .optional()

export const itemSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1, "ID is required")
    .max(100, "ID must be 100 characters or fewer")
    .regex(ID_PATTERN, "ID can only contain lowercase letters, numbers and single hyphens"),
  name: z.string().trim().min(1, "Name is required").max(300, "Name must be 300 characters or fewer"),
  status: z.string().trim().min(1, "Status is required").max(60, "Status must be 60 characters or fewer"),
  casNo: optionalText(40),
  molecularFormula: optionalText(200),
  molecularWeight: optionalText(60),
  catNo: optionalText(60),
  hsnCode: optionalText(20),
  countryOfOrigin: optionalText(80),
  shippingTemperature: optionalText(80),
  description: optionalText(5000),
  iupacName: optionalText(5000),
  synonym: optionalText(2000),
  smiles: optionalText(5000),
  structureImage: optionalText(500).refine(
    (value) => !value || /^\/(?!\/)/.test(value) || /^https:\/\//.test(value),
    "Image must start with / or https://",
  ),
})

function uniqueIds(items: { id: string }[], ctx: z.RefinementCtx, label: string) {
  const seen = new Set<string>()
  items.forEach((item, index) => {
    if (seen.has(item.id)) {
      ctx.addIssue({ code: "custom", message: `${label} ID "${item.id}" is used more than once`, path: [index, "id"] })
    }
    seen.add(item.id)
  })
}

export const productSchema = itemSchema.extend({
  impurities: z.array(itemSchema).max(500).superRefine((items, ctx) => uniqueIds(items, ctx, "Impurity")),
  related: z.array(itemSchema).max(200).superRefine((items, ctx) => uniqueIds(items, ctx, "Related item")),
})

export const catalogSchema = z.object({
  version: z.literal(1),
  updatedAt: z.string(),
  products: z.array(productSchema).max(2000).superRefine((items, ctx) => uniqueIds(items, ctx, "Product")),
})

export type CatalogItem = z.infer<typeof itemSchema>
export type Product = z.infer<typeof productSchema>
export type Catalog = z.infer<typeof catalogSchema>
