"use client"

import { useRef, useState, useTransition, type ChangeEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  deleteProductAction,
  importCatalogAction,
  logoutAction,
  previewImportAction,
} from "@/app/actions/admin"
import { StatusBadge } from "@/components/status-badge"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import type { ImportPreview } from "@/lib/catalog/edit"
import { dangerButton, errorClass, inputClass, primaryButton, secondaryButton, warningClass } from "./styles"

interface Row {
  id: string
  name: string
  casNo?: string
  status: string
  impurities: number
  related: number
  warnings: string[]
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

export function AdminProductList({ rows, revision, readOnly }: { rows: Row[]; revision: string; readOnly: boolean }) {
  const [term, setTerm] = useState("")
  const [error, setError] = useState("")
  const [toDelete, setToDelete] = useState<Row | null>(null)
  const [toImport, setToImport] = useState<{ data: unknown; preview: ImportPreview } | null>(null)
  const [pending, startTransition] = useTransition()
  const fileRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  const query = term.trim().toLowerCase()
  const shown = rows.filter((row) => [row.name, row.casNo, row.id].some((v) => v?.toLowerCase().includes(query)))

  const run = (action: () => Promise<{ ok: true } | { ok: false; error: string }>) =>
    startTransition(async () => {
      setError("")
      const result = await action()
      setToDelete(null)
      setToImport(null)
      if (result.ok) router.refresh()
      else setError(result.error)
    })

  const chooseFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    startTransition(async () => {
      setError("")
      let data: unknown
      try {
        data = JSON.parse(await file.text())
      } catch {
        setError("That file is not valid JSON.")
        return
      }
      const result = await previewImportAction(data)
      if (result.ok) setToImport({ data, preview: result.preview })
      else setError(result.error)
    })
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-bold">Products</h1>
        <Link href="/products" className={secondaryButton}>View site</Link>
        <a href="/admin/products/export" className={secondaryButton}>Download JSON</a>
        <button type="button" disabled={pending || readOnly} onClick={() => fileRef.current?.click()} className={secondaryButton}>
          Import JSON
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" onChange={chooseFile} className="hidden" aria-label="Import JSON file" />
        <form action={logoutAction}>
          <button type="submit" className={secondaryButton}>Sign out</button>
        </form>
        <Link href="/admin/products/new" className={primaryButton}>Add product</Link>
      </div>

      {readOnly && (
        <p className={`${warningClass} mb-4`}>
          Saving is not set up on this server, so changes will be rejected. Connect a Vercel Blob store, or add
          CATALOG_GITHUB_TOKEN and CATALOG_GITHUB_REPO, or CATALOG_FILE. The README explains how.
        </p>
      )}
      {error && <p role="alert" className={`${errorClass} mb-4`}>{error}</p>}

      <input
        type="search"
        aria-label="Search products"
        placeholder="Search by name, CAS or ID"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        className={`${inputClass} mb-4 max-w-md`}
      />

      <div className="overflow-x-auto rounded-xl border border-white/10">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-white/5 text-white/60">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">CAS No</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Impurities</th>
              <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => (
              <tr key={row.id} className="border-t border-white/10 align-top">
                <td className="px-4 py-3">
                  <Link href={`/admin/products/${row.id}`} className="font-semibold hover:text-cyan-400">{row.name}</Link>
                  {row.warnings.length > 0 && (
                    <details className="mt-1 text-xs text-yellow-200">
                      <summary className="cursor-pointer">{plural(row.warnings.length, "value", "values")} to check</summary>
                      <ul className="mt-1 list-disc space-y-1 pl-4">
                        {row.warnings.map((warning) => <li key={warning}>{warning}</li>)}
                      </ul>
                    </details>
                  )}
                </td>
                <td className="px-4 py-3 tabular-nums">{row.casNo ?? "–"}</td>
                <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
                <td className="px-4 py-3 text-right tabular-nums">{row.impurities}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <Link href={`/admin/products/${row.id}`} className={secondaryButton}>Edit</Link>
                    <button type="button" disabled={pending || readOnly} onClick={() => setToDelete(row)} className={dangerButton}>
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-white/60">No products match.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <AlertDialog open={toDelete !== null} onOpenChange={(open) => !open && !pending && setToDelete(null)}>
        <AlertDialogContent className="border-white/10 bg-neutral-900 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {toDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription className="text-white/70">
              This also deletes {plural(toDelete?.impurities ?? 0, "impurity", "impurities")} and{" "}
              {plural(toDelete?.related ?? 0, "related item", "related items")}. Their pages will stop working.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/20 bg-transparent text-white">Cancel</AlertDialogCancel>
            <button
              type="button"
              disabled={pending}
              onClick={() => toDelete && run(() => deleteProductAction(toDelete.id, revision))}
              className={dangerButton}
            >
              {pending ? "Deleting…" : "Delete product"}
            </button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={toImport !== null} onOpenChange={(open) => !open && !pending && setToImport(null)}>
        <AlertDialogContent className="max-h-[85vh] overflow-y-auto border-white/10 bg-neutral-900 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Replace the catalog with this file?</AlertDialogTitle>
            <AlertDialogDescription className="text-white/70">
              Products missing from the file will be removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {toImport && (
            <dl className="space-y-2 text-sm">
              {(["added", "changed", "removed"] as const).map((kind) => (
                <div key={kind}>
                  <dt className="font-semibold capitalize">{kind}: {toImport.preview[kind].length}</dt>
                  <dd className="text-white/70">{toImport.preview[kind].join(", ")}</dd>
                </div>
              ))}
            </dl>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/20 bg-transparent text-white">Cancel</AlertDialogCancel>
            <button
              type="button"
              disabled={pending}
              onClick={() => toImport && run(() => importCatalogAction(toImport.data, revision))}
              className={primaryButton}
            >
              {pending ? "Importing…" : "Import"}
            </button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}
