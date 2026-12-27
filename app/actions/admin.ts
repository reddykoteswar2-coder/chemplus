"use server"

import { revalidatePath, updateTag } from "next/cache"
import { redirect } from "next/navigation"
import { requireAdmin, signIn, signOut } from "@/lib/admin/session"
import { CATALOG_TAG } from "@/lib/catalog"
import { CatalogError, compareCatalogs, removeProduct, replaceCatalog, upsertProduct, type ImportPreview } from "@/lib/catalog/edit"
import type { Catalog } from "@/lib/catalog/schema"
import { getStore } from "@/lib/catalog/store"
import { clientIp, isRateLimited } from "@/lib/rate-limit"

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string }

export async function loginAction(_: string | null, form: FormData): Promise<string | null> {
  if (isRateLimited(`login:${await clientIp()}`, 5, 15 * 60_000)) {
    return "Too many attempts. Wait 15 minutes and try again."
  }
  const username = String(form.get("username") ?? "").slice(0, 200)
  const password = String(form.get("password") ?? "").slice(0, 500)
  if (!(await signIn(username, password))) return "Wrong username or password."
  redirect("/admin/products")
}

export async function logoutAction() {
  await signOut()
  redirect("/admin/login")
}

function failure(error: unknown): { ok: false; error: string } {
  if (error instanceof CatalogError) return { ok: false, error: error.message }
  console.error("Catalog save failed:", error)
  return { ok: false, error: "The catalog storage could not be reached. Nothing was saved. Try again shortly." }
}

async function save(revision: unknown, message: string, edit: (catalog: Catalog) => Catalog): Promise<Result> {
  try {
    const store = getStore()
    const { catalog } = await store.read()
    // The store compares this with the live revision, so a stale page can never overwrite newer data
    await store.write(edit(catalog), String(revision), message)
  } catch (error) {
    return failure(error)
  }
  updateTag(CATALOG_TAG)
  revalidatePath("/", "layout")
  return { ok: true }
}

export async function saveProductAction(originalId: string | null, product: unknown, revision: string): Promise<Result> {
  await requireAdmin()
  const verb = originalId === null ? "Add" : "Update"
  return save(revision, `${verb} product from admin`, (catalog) => upsertProduct(catalog, originalId, product))
}

export async function deleteProductAction(id: string, revision: string): Promise<Result> {
  await requireAdmin()
  return save(revision, "Delete product from admin", (catalog) => removeProduct(catalog, id))
}

export async function previewImportAction(input: unknown): Promise<Result<{ preview: ImportPreview }>> {
  await requireAdmin()
  try {
    const { catalog } = await getStore().read()
    return { ok: true, preview: compareCatalogs(catalog, replaceCatalog(catalog, input)) }
  } catch (error) {
    return failure(error)
  }
}

export async function importCatalogAction(input: unknown, revision: string): Promise<Result> {
  await requireAdmin()
  return save(revision, "Import catalog from admin", (catalog) => replaceCatalog(catalog, input))
}
