"use client"

import { useEffect, useState, useTransition, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { saveProductAction } from "@/app/actions/admin"
import { itemWarnings } from "@/lib/catalog/checks"
import type { CatalogItem, Product } from "@/lib/catalog/schema"
import { dangerButton, errorClass, inputClass, primaryButton, secondaryButton, warningClass } from "./styles"

type FieldKey = keyof CatalogItem
/** key keeps React inputs attached to the right item while IDs are being edited */
type Draft = CatalogItem & { key: string; idEdited: boolean }

const SHORT_FIELDS: { name: FieldKey; label: string; hint?: string }[] = [
  { name: "casNo", label: "CAS number", hint: "For example 910463-68-2. Leave empty if not available." },
  { name: "catNo", label: "CP CAT number" },
  { name: "molecularFormula", label: "Molecular formula" },
  { name: "molecularWeight", label: "Molecular weight" },
  { name: "hsnCode", label: "HSN code" },
  { name: "countryOfOrigin", label: "Country of origin" },
  { name: "shippingTemperature", label: "Shipping temperature" },
  { name: "structureImage", label: "Structure image", hint: "A file in the public folder, such as /name.png, or an https:// link." },
]
const LONG_FIELDS: { name: FieldKey; label: string }[] = [
  { name: "description", label: "Description" },
  { name: "synonym", label: "Synonym" },
  { name: "iupacName", label: "IUPAC name or sequence" },
  { name: "smiles", label: "SMILES" },
]

const slugify = (name: string) =>
  name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100)

let nextKey = 0
const toDraft = (item: CatalogItem): Draft => ({ ...item, key: `item-${nextKey++}`, idEdited: true })
const blank = (status: string): Draft => ({ id: "", name: "", status, key: `item-${nextKey++}`, idEdited: false })

function toItem({ key: _key, idEdited: _idEdited, ...item }: Draft): CatalogItem {
  return item
}

function ItemFields({ item, onChange }: { item: Draft; onChange: (item: Draft) => void }) {
  const set = (name: FieldKey, value: string) => {
    const next = { ...item, [name]: value }
    if (name === "name" && !item.idEdited) next.id = slugify(value)
    if (name === "id") next.idEdited = true
    onChange(next)
  }
  const warnings = itemWarnings(item)
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm">
          <span>Name (required)</span>
          <input required maxLength={300} value={item.name} onChange={(e) => set("name", e.target.value)} className={inputClass} />
        </label>
        <label className="space-y-1.5 text-sm">
          <span>ID used in the web address (required)</span>
          <input
            required
            maxLength={100}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            title="Lowercase letters, numbers and single hyphens"
            value={item.id}
            onChange={(e) => set("id", e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="space-y-1.5 text-sm">
          <span>Status (required)</span>
          <input required maxLength={60} list="status-options" value={item.status} onChange={(e) => set("status", e.target.value)} className={inputClass} />
        </label>
        {SHORT_FIELDS.map(({ name, label, hint }) => (
          <label key={name} className="space-y-1.5 text-sm">
            <span>{label}</span>
            <input value={item[name] ?? ""} onChange={(e) => set(name, e.target.value)} className={inputClass} />
            {hint && <span className="block text-xs text-white/50">{hint}</span>}
          </label>
        ))}
      </div>
      {LONG_FIELDS.map(({ name, label }) => (
        <label key={name} className="block space-y-1.5 text-sm">
          <span>{label}</span>
          <textarea rows={2} value={item[name] ?? ""} onChange={(e) => set(name, e.target.value)} className={inputClass} />
        </label>
      ))}
      {warnings.length > 0 && (
        <ul className={warningClass}>
          {warnings.map((warning) => <li key={warning}>{warning}</li>)}
        </ul>
      )}
    </div>
  )
}

interface ItemListProps {
  title: string
  noun: string
  items: Draft[]
  onChange: (items: Draft[]) => void
}

function ItemList({ title, noun, items, onChange }: ItemListProps) {
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [confirmKey, setConfirmKey] = useState<string | null>(null)
  return (
    <section className="rounded-xl border border-white/10 p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title} ({items.length})</h2>
        <button
          type="button"
          className={secondaryButton}
          onClick={() => {
            const item = blank("Synthesis on demand")
            onChange([...items, item])
            setOpenKey(item.key)
          }}
        >
          Add {noun}
        </button>
      </div>
      <ul className="divide-y divide-white/10">
        {items.map((item) => {
          const open = openKey === item.key
          return (
            <li key={item.key} className="py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-auto min-w-0 break-words text-sm font-medium">
                  {item.name || `New ${noun}`}
                  {itemWarnings(item).length > 0 && <span className="ml-2 text-xs text-yellow-200">Check values</span>}
                </span>
                <button type="button" aria-expanded={open} className={secondaryButton} onClick={() => setOpenKey(open ? null : item.key)}>
                  {open ? "Close" : "Edit"}
                </button>
                <button
                  type="button"
                  className={dangerButton}
                  onClick={() => {
                    if (confirmKey === item.key) onChange(items.filter((other) => other.key !== item.key))
                    else setConfirmKey(item.key)
                  }}
                  onBlur={() => setConfirmKey(null)}
                >
                  {confirmKey === item.key ? "Confirm delete" : "Delete"}
                </button>
              </div>
              {/* Kept in the page while closed so the browser still checks required fields */}
              <div className={open ? "mt-4" : "hidden"} onInvalid={() => setOpenKey(item.key)}>
                <ItemFields item={item} onChange={(next) => onChange(items.map((other) => (other.key === item.key ? next : other)))} />
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function ProductForm({ product, revision }: { product: Product | null; revision: string }) {
  const [main, setMain] = useState<Draft>(() => {
    if (!product) return blank("In Stock")
    const { impurities: _impurities, related: _related, ...item } = product
    return toDraft(item)
  })
  const [impurities, setImpurities] = useState(() => (product?.impurities ?? []).map(toDraft))
  const [related, setRelated] = useState(() => (product?.related ?? []).map(toDraft))
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState("")
  const [pending, startTransition] = useTransition()
  const router = useRouter()

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  const edit = <T,>(setter: (value: T) => void) => (value: T) => {
    setDirty(true)
    setter(value)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    startTransition(async () => {
      setError("")
      const result = await saveProductAction(
        product?.id ?? null,
        { ...toItem(main), impurities: impurities.map(toItem), related: related.map(toItem) },
        revision,
      )
      if (!result.ok) {
        setError(result.error)
        return
      }
      setDirty(false)
      router.push("/admin/products")
      router.refresh()
    })
  }

  const originalImpurityIds = new Set(product?.impurities.map((item) => item.id))
  const keptIds = new Set(impurities.map((item) => item.id))
  // A new product ID also moves every impurity page, because their addresses start with it
  const productMoved = product !== null && product.id !== main.id
  const removedAddresses = [
    ...(productMoved ? [`/products/${product.id}`] : []),
    ...[...originalImpurityIds].filter((id) => productMoved || !keptIds.has(id)).map((id) => `/products/${product!.id}/${id}`),
  ]

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <Link href="/admin/products" className="text-sm text-white/70 hover:text-cyan-400">Back to products</Link>
      <h1 className="mb-6 mt-2 text-2xl font-bold">{product ? `Edit ${product.name}` : "Add product"}</h1>
      <datalist id="status-options">
        <option value="In Stock" />
        <option value="Synthesis on demand" />
      </datalist>
      <form onSubmit={submit} className="space-y-6">
        <section className="rounded-xl border border-white/10 p-5">
          <h2 className="mb-4 text-lg font-semibold">Product details</h2>
          <ItemFields item={main} onChange={edit(setMain)} />
        </section>
        <ItemList title="Impurities" noun="impurity" items={impurities} onChange={edit(setImpurities)} />
        <ItemList title="Related items" noun="related item" items={related} onChange={edit(setRelated)} />

        <div className="sticky bottom-0 space-y-3 border-t border-white/10 bg-neutral-950/95 py-4">
          {removedAddresses.length > 0 && (
            <p className={warningClass}>
              After saving, these web addresses will stop working: {removedAddresses.slice(0, 5).join(", ")}
              {removedAddresses.length > 5 && ` and ${removedAddresses.length - 5} more`}
            </p>
          )}
          {error && <p role="alert" className={errorClass}>{error}</p>}
          <div className="flex justify-end gap-3">
            <Link href="/admin/products" className={secondaryButton}>Cancel</Link>
            <button type="submit" disabled={pending} className={primaryButton}>{pending ? "Saving…" : "Save product"}</button>
          </div>
        </div>
      </form>
    </main>
  )
}
