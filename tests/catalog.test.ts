import assert from "node:assert/strict"
import { copyFile, mkdtemp, readFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { test } from "node:test"
import { formulaWeight, isValidCas, itemWarnings } from "../lib/catalog/checks"
import { CatalogError, compareCatalogs, removeProduct, replaceCatalog, upsertProduct } from "../lib/catalog/edit"
import { buildSearchIndex, searchIndex } from "../lib/catalog/search"
import { bundledCatalog, createBlobStore, createFileStore, createGitHubStore, getStore } from "../lib/catalog/store"

const catalog = bundledCatalog()
const semaglutide = catalog.products.find((p) => p.id === "semaglutide")!
const blank = { impurities: [], related: [] }

test("the shipped catalog has every product, impurity and related item", () => {
  assert.equal(catalog.products.length, 17)
  assert.equal(catalog.products.flatMap((p) => p.impurities).length, 56)
  assert.equal(catalog.products.flatMap((p) => p.related).length, 3)
})

test("CAS check digits", () => {
  assert.ok(isValidCas("910463-68-2"))
  assert.ok(!isValidCas("910463-68-3"))
  assert.ok(!isValidCas("not a cas"))
})

test("weights are worked out from simple formulas only", () => {
  assert.ok(Math.abs(formulaWeight("H2O")! - 18.015) < 0.01)
  assert.equal(formulaWeight("C52H74N16O15S2 : C2H4O2"), null)
  assert.equal(itemWarnings({ molecularFormula: "H2O", molecularWeight: "25" }).length, 1)
})

test("search covers CAS, impurity names and formulas", () => {
  const index = buildSearchIndex(catalog)
  assert.equal(searchIndex(index, "910463-68-2")[0].href, "/products/semaglutide")
  assert.equal(searchIndex(index, "des-thr5")[0].href, "/products/semaglutide/impurity-4")
  assert.equal(searchIndex(index, "C46H64N14O12S2")[0].name, "Desmopressin")
  assert.equal(searchIndex(index, "  ").length, 0)
  assert.equal(new Set(index.map((entry) => entry.key)).size, index.length)
})

test("add, edit, rename and delete a product", () => {
  const added = upsertProduct(catalog, null, { id: "aviptadil", name: "Aviptadil", status: "In Stock", ...blank })
  assert.equal(added.products.length, 18)
  assert.equal(added.products[1].id, "aviptadil", "kept in alphabetical order")
  const renamed = upsertProduct(added, "aviptadil", { id: "vip", name: "Aviptadil", status: "In Stock", casNo: " ", ...blank })
  assert.ok(renamed.products.some((p) => p.id === "vip") && !renamed.products.some((p) => p.id === "aviptadil"))
  assert.equal(removeProduct(renamed, "vip").products.length, 17)
  assert.throws(() => removeProduct(catalog, "missing"), CatalogError)
})

test("invalid data is rejected", () => {
  const bad = (input: object, id: string | null = null) => assert.throws(() => upsertProduct(catalog, id, input), CatalogError)
  bad({ id: "x", status: "In Stock", ...blank })
  bad({ id: "Bad ID", name: "X", status: "In Stock", ...blank })
  bad({ id: "semaglutide", name: "X", status: "In Stock", ...blank })
  bad({ id: "x", name: "X", status: "In Stock", casNo: "123-45-9", ...blank })
  bad({ id: "x", name: "X", status: "In Stock", structureImage: "javascript:alert(1)", ...blank })
  bad({ ...semaglutide, impurities: [semaglutide.impurities[0], semaglutide.impurities[0]] }, "semaglutide")
  bad({ id: "gone", name: "Gone", status: "In Stock", ...blank }, "gone")
})

test("an existing invalid CAS number does not block other edits", () => {
  const vosoritide = catalog.products.find((p) => p.id === "vosoritide")!
  assert.ok(!isValidCas(vosoritide.casNo!))
  assert.doesNotThrow(() => upsertProduct(catalog, "vosoritide", { ...vosoritide, catNo: "CP-1" }))
})

test("import preview and empty import", () => {
  const next = structuredClone(catalog)
  next.products.shift()
  next.products[0].catNo = "CP-2"
  const preview = compareCatalogs(catalog, replaceCatalog(catalog, next))
  assert.deepEqual(preview, { added: [], changed: ["Desmopressin"], removed: ["Abaloparatide"] })
  assert.deepEqual(compareCatalogs(catalog, replaceCatalog(catalog, catalog)), { added: [], changed: [], removed: [] })
  assert.throws(() => replaceCatalog(catalog, { version: 1, updatedAt: "", products: [] }), CatalogError)
  assert.throws(() => replaceCatalog(catalog, { hello: 1 }), CatalogError)
})

test("the file store rejects stale and simultaneous saves", async () => {
  const file = path.join(await mkdtemp(path.join(tmpdir(), "catalog-")), "products.json")
  await copyFile("data/products.json", file)
  const store = createFileStore(file)
  const { revision } = await store.read()
  const results = await Promise.allSettled([
    store.write(removeProduct(catalog, "abaloparatide"), revision, ""),
    store.write(removeProduct(catalog, "glucagon"), revision, ""),
  ])
  assert.deepEqual(results.map((r) => r.status), ["fulfilled", "rejected"])
  const saved = JSON.parse(await readFile(file, "utf8"))
  assert.ok(saved.products.some((p: { id: string }) => p.id === "glucagon"))
})

test("the GitHub store sends the revision and reports conflicts", async (t) => {
  const store = createGitHubStore({ token: "t", repo: "o/r", branch: "main", path: "data/products.json" })
  let sent: Record<string, string> = {}
  let status = 200
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    if (init.method !== "PUT") {
      const content = Buffer.from(JSON.stringify(catalog)).toString("base64")
      return Response.json({ sha: "abc", encoding: "base64", content })
    }
    sent = JSON.parse(String(init.body))
    return Response.json({ content: { sha: "def" } }, { status })
  })
  const snapshot = await store.read()
  assert.equal(snapshot.revision, "abc")
  assert.equal(snapshot.catalog.products.length, 17)
  assert.equal(await store.write(catalog, "abc", "Save"), "def")
  assert.equal(sent.sha, "abc")
  assert.equal(sent.branch, "main")
  assert.ok(JSON.parse(Buffer.from(sent.content, "base64").toString()).products.length === 17)
  status = 409
  await assert.rejects(store.write(catalog, "old", "Save"), CatalogError)
  status = 500
  await assert.rejects(store.write(catalog, "abc", "Save"), (error) => !(error instanceof CatalogError))
})

test("the Blob store keeps a backup and rejects stale saves", async (t) => {
  process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_teststore_secret"
  t.after(() => delete process.env.BLOB_READ_WRITE_TOKEN)
  let etag = '"one"'
  let status = 200
  const puts: { path: string; ifMatch: string | null; body: string }[] = []
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : String(input))
    if (init?.method !== "PUT") {
      return new Response(JSON.stringify(catalog), { headers: { etag: `W/${etag}`, "content-type": "application/json", "last-modified": new Date().toUTCString() } })
    }
    const path = url.searchParams.get("pathname") ?? url.pathname
    const ifMatch = new Headers(init.headers).get("x-if-match")
    puts.push({ path, ifMatch, body: String(init.body) })
    if (ifMatch && status !== 200) return Response.json({ error: { code: "precondition_failed", message: "ETag mismatch" } }, { status })
    return Response.json({ url: "u", downloadUrl: "d", pathname: path, contentType: "application/json", contentDisposition: "", etag: '"two"' })
  })
  assert.equal(getStore().kind, "blob")
  const store = createBlobStore()
  const { revision, catalog: read } = await store.read()
  assert.equal(revision, '"one"')
  assert.equal(read.products.length, 17)

  assert.equal(await store.write(removeProduct(read, "glucagon"), revision, ""), '"two"')
  assert.equal(puts.length, 2)
  assert.match(puts[0].path, /backups\//)
  assert.equal(JSON.parse(puts[0].body).products.length, 17)
  assert.equal(puts[1].ifMatch, '"one"')
  assert.equal(JSON.parse(puts[1].body).products.length, 16)

  // Changed before the save started: nothing is written
  etag = '"other"'
  await assert.rejects(store.write(read, revision, ""), CatalogError)
  assert.equal(puts.length, 2)
  // Changed while saving: the store itself refuses
  etag = '"one"'
  status = 412
  await assert.rejects(store.write(read, revision, ""), CatalogError)
})

test("saving is refused when no storage is configured", async () => {
  assert.equal(getStore().kind, "bundled")
  await assert.rejects(getStore().write(catalog, "bundled", ""), CatalogError)
})
