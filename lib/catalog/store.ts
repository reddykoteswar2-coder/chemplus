import { createHash, randomUUID } from "node:crypto"
import { readFile, rename, writeFile } from "node:fs/promises"
import path from "node:path"
import { BlobPreconditionFailedError, get, put } from "@vercel/blob"
import bundled from "@/data/products.json"
import { CatalogError } from "./edit"
import { catalogSchema, type Catalog } from "./schema"

/**
 * Where products.json lives.
 *
 * - GitHub: used when CATALOG_GITHUB_TOKEN and CATALOG_GITHUB_REPO are set. Every save is a commit. Works on any host.
 * - Blob:   used when a private Vercel Blob store is connected to the project. Each save first keeps a dated backup.
 * - File:   used in development, or in production when CATALOG_FILE points at a persistent disk.
 * - Bundled: the copy built into the site. Read-only; used when none of the above is configured.
 */
export interface CatalogSnapshot {
  catalog: Catalog
  revision: string
}

export interface CatalogStore {
  kind: "github" | "blob" | "file" | "bundled"
  read(): Promise<CatalogSnapshot>
  /** Saves only if the stored revision still matches; otherwise throws a CatalogError. */
  write(catalog: Catalog, revision: string, message: string): Promise<string>
}

const STALE_MESSAGE =
  "Someone else saved the catalog after you opened this page. Your change was not saved. Reload the page and try again."

const serialize = (catalog: Catalog) => `${JSON.stringify(catalog, null, 2)}\n`
const hash = (text: string) => createHash("sha256").update(text).digest("hex")
const parseCatalog = (text: string) => catalogSchema.parse(JSON.parse(text))

export const bundledCatalog = (): Catalog => catalogSchema.parse(bundled)

// Saves in one server process run one after another, so the revision check and write cannot interleave
let queue: Promise<unknown> = Promise.resolve()

export function createFileStore(file: string): CatalogStore {
  return {
    kind: "file",
    async read() {
      const text = await readFile(file, "utf8")
      return { catalog: parseCatalog(text), revision: hash(text) }
    },
    write(catalog, revision) {
      const task = queue.then(async () => {
        if (hash(await readFile(file, "utf8")) !== revision) throw new CatalogError(STALE_MESSAGE)
        const text = serialize(catalog)
        const temporary = `${file}.${randomUUID()}.tmp`
        await writeFile(temporary, text, "utf8")
        await rename(temporary, file)
        return hash(text)
      })
      queue = task.catch(() => undefined)
      return task
    },
  }
}

export function createGitHubStore(options: { token: string; repo: string; branch: string; path: string }): CatalogStore {
  const url = `https://api.github.com/repos/${options.repo}/contents/${options.path}`
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${options.token}`,
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "chemplus-catalog",
  }
  return {
    kind: "github",
    async read() {
      const response = await fetch(`${url}?ref=${encodeURIComponent(options.branch)}`, { headers, cache: "no-store" })
      if (!response.ok) throw new Error(`GitHub read failed with status ${response.status}`)
      const file = (await response.json()) as { sha: string; content: string; encoding: string }
      if (file.encoding !== "base64") throw new Error("products.json is too large for the GitHub Contents API (1 MB)")
      return { catalog: parseCatalog(Buffer.from(file.content, "base64").toString("utf8")), revision: file.sha }
    },
    async write(catalog, revision, message) {
      const response = await fetch(url, {
        method: "PUT",
        headers: { ...headers, "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          message,
          branch: options.branch,
          sha: revision,
          content: Buffer.from(serialize(catalog), "utf8").toString("base64"),
        }),
      })
      if (response.status === 409) throw new CatalogError(STALE_MESSAGE)
      if (!response.ok) throw new Error(`GitHub save failed with status ${response.status}`)
      return ((await response.json()) as { content: { sha: string } }).content.sha
    },
  }
}

const BLOB_PATH = "products.json"

export function createBlobStore(): CatalogStore {
  const load = async () => {
    // Skips the CDN copy, which can be up to a minute behind the last save
    const file = await get(BLOB_PATH, { access: "private", useCache: false })
    if (file?.statusCode !== 200) throw new Error(`${BLOB_PATH} was not found in the Blob store`)
    // Downloads are compressed, which marks the ETag as weak (W/"..."). ifMatch only accepts the plain form.
    return { text: await new Response(file.stream).text(), revision: file.blob.etag.replace(/^W\//, "") }
  }
  return {
    kind: "blob",
    async read() {
      const { text, revision } = await load()
      return { catalog: parseCatalog(text), revision }
    },
    async write(catalog, revision) {
      const current = await load()
      if (current.revision !== revision) throw new CatalogError(STALE_MESSAGE)
      const options = { access: "private", contentType: "application/json" } as const
      await put(`backups/${new Date().toISOString().replace(/[:.]/g, "-")}.json`, current.text, { ...options, addRandomSuffix: true })
      try {
        return (await put(BLOB_PATH, serialize(catalog), { ...options, allowOverwrite: true, ifMatch: revision })).etag
      } catch (error) {
        if (error instanceof BlobPreconditionFailedError) throw new CatalogError(STALE_MESSAGE)
        throw error
      }
    },
  }
}

const bundledStore: CatalogStore = {
  kind: "bundled",
  async read() {
    return { catalog: bundledCatalog(), revision: "bundled" }
  },
  async write() {
    throw new CatalogError("Saving is not set up on this server. Connect a Vercel Blob store, or add CATALOG_GITHUB_TOKEN and CATALOG_GITHUB_REPO, or CATALOG_FILE.")
  },
}

/** True when a Blob store is connected to this deployment. */
export const usesBlob = () => Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN)

export function getStore(): CatalogStore {
  const { CATALOG_GITHUB_TOKEN, CATALOG_GITHUB_REPO, CATALOG_GITHUB_BRANCH, CATALOG_FILE, NODE_ENV } = process.env
  if (CATALOG_GITHUB_TOKEN && CATALOG_GITHUB_REPO) {
    return createGitHubStore({
      token: CATALOG_GITHUB_TOKEN,
      repo: CATALOG_GITHUB_REPO,
      branch: CATALOG_GITHUB_BRANCH || "main",
      path: "data/products.json",
    })
  }
  if (usesBlob()) return createBlobStore()
  if (CATALOG_FILE) return createFileStore(/* turbopackIgnore: true */ CATALOG_FILE)
  if (NODE_ENV === "development") return createFileStore(path.join(process.cwd(), "data/products.json"))
  return bundledStore
}
