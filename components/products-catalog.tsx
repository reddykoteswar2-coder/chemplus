"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Search } from "lucide-react"
import { Field, cardClass } from "@/components/product-field"
import { StatusBadge } from "@/components/status-badge"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { searchIndex, type SearchEntry } from "@/lib/catalog/search"
import { cn } from "@/lib/utils"

const LETTERS = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i))
const firstLetter = (entry: SearchEntry) => entry.name[0].toUpperCase()

function EntryCard({ entry }: { entry: SearchEntry }) {
  return (
    <Link href={entry.href} className="block group">
      <div
        className={cn(
          cardClass,
          "p-6 h-full transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl hover:shadow-cyan-500/20",
        )}
      >
        <h3 className="text-lg font-bold leading-snug text-white group-hover:text-cyan-400 transition-colors break-words">
          {entry.name}
        </h3>
        {entry.type !== "main" && (
          <p className="mt-1 text-xs text-white/60">
            {entry.parent} {entry.type === "impurity" ? "impurity" : "related product"}
          </p>
        )}
        <div className="mt-5 space-y-3">
          <Field label="CAS No" value={entry.casNo} />
          <Field label="Molecular Formula" value={entry.molecularFormula} />
          <StatusBadge status={entry.status} />
        </div>
      </div>
    </Link>
  )
}

/** Reads ?search= from the address bar and keeps it in step with the search box. */
export function ProductsCatalog({ index }: { index: SearchEntry[] }) {
  const urlTerm = useSearchParams().get("search") ?? ""
  const [term, setTerm] = useState(urlTerm)
  const written = useRef(urlTerm)

  // The header search and the back button change the URL from outside this box
  useEffect(() => {
    if (urlTerm !== written.current) {
      written.current = urlTerm
      setTerm(urlTerm)
    }
  }, [urlTerm])

  const changeTerm = (value: string) => {
    setTerm(value)
    written.current = value
    window.history.replaceState(null, "", value ? `/products?search=${encodeURIComponent(value)}` : "/products")
  }

  return <CatalogView index={index} term={term} onTermChange={changeTerm} />
}

interface CatalogViewProps {
  index: SearchEntry[]
  term: string
  onTermChange?: (value: string) => void
}

export function CatalogView({ index, term, onTermChange }: CatalogViewProps) {
  const [letter, setLetter] = useState<string | null>(null)
  const products = index.filter((entry) => entry.type === "main")
  const available = new Set(products.map(firstLetter))
  const searching = term.trim() !== ""
  const shown = searching ? searchIndex(index, term) : products.filter((p) => !letter || firstLetter(p) === letter)

  return (
    <>
        {/* Hero Section */}
        <section className="pt-8 sm:pt-12 pb-12 sm:pb-16 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-cyan-500/10 rounded-full blur-3xl animate-pulse"></div>
            <div
              className="absolute bottom-0 left-1/4 w-[600px] h-[600px] bg-teal-500/10 rounded-full blur-3xl animate-pulse"
              style={{ animationDelay: "1.5s" }}
            ></div>
          </div>

          <div className="container mx-auto relative z-10">
            <div className="max-w-5xl mx-auto text-center">
              <h1>
                <Badge
                  variant="outline"
                  className="mb-8 sm:mb-10 px-6 py-3 text-lg sm:text-xl shadow-lg border-white/20 backdrop-blur-xl bg-black/40 text-white/90"
                >
                  Peptide Product Catalog
                </Badge>
              </h1>
              <p className="text-3xl sm:text-4xl md:text-5xl text-white/70 max-w-3xl mx-auto leading-relaxed font-light">
                Explore our extensive range of peptide pharmaceutical products organized alphabetically
              </p>

              {/* Search Bar */}
              <div className="max-w-3xl mx-auto mt-10 sm:mt-12 relative">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-white/50 z-10 pointer-events-none" />
                <Input
                  type="search"
                  aria-label="Search products"
                  placeholder="Search by name, CAS number, formula or impurity"
                  value={term}
                  readOnly={!onTermChange}
                  onChange={(e) => onTermChange?.(e.target.value)}
                  className="w-full pl-16 pr-6 py-6 rounded-2xl bg-black/40 backdrop-blur-xl border border-white/10 focus:border-cyan-500/50 focus:ring-2 focus:ring-cyan-500/20 outline-none transition-all shadow-lg text-base sm:text-xl text-white placeholder:text-white/50"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Visual Showcase Section */}
        <section className="py-8 px-4 sm:px-6 lg:px-8 bg-black relative overflow-hidden">
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-1/3 left-1/3 w-[600px] h-[600px] bg-cyan-500/5 rounded-full blur-3xl"></div>
            <div className="absolute bottom-1/3 right-1/3 w-[500px] h-[500px] bg-teal-500/5 rounded-full blur-3xl"></div>
          </div>
          <div className="container mx-auto relative z-10">
            <div className="grid md:grid-cols-3 gap-6">
              <div className="relative h-48 rounded-2xl overflow-hidden shadow-xl group border border-white/10 bg-black/40 backdrop-blur-sm">
                <Image
                  src="/pharmaceutical-chemical-compounds-in-test-tubes-.jpg"
                  alt="Chemical compounds testing"
                  fill
                  className="object-cover group-hover:scale-[1.15] transition-all duration-1000 ease-out opacity-60"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent flex items-end p-5">
                  <h3 className="text-base font-bold text-white">Chemical Analysis</h3>
                </div>
              </div>
              <div className="relative h-48 rounded-2xl overflow-hidden shadow-xl group border border-white/10 bg-black/40 backdrop-blur-sm">
                <Image
                  src="/pharmaceutical-production-line-with-automated-ma.jpg"
                  alt="Automated production line"
                  fill
                  className="object-cover group-hover:scale-[1.15] transition-all duration-1000 ease-out opacity-60"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent flex items-end p-5">
                  <h3 className="text-base font-bold text-white">Automated Manufacturing</h3>
                </div>
              </div>
              <div className="relative h-48 rounded-2xl overflow-hidden shadow-xl group border border-white/10 bg-black/40 backdrop-blur-sm">
                <Image
                  src="/pharmaceutical-scientist-in-clean-room-with-advan.jpg"
                  alt="Clean room operations"
                  fill
                  className="object-cover group-hover:scale-[1.15] transition-all duration-1000 ease-out opacity-60"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent flex items-end p-5">
                  <h3 className="text-base font-bold text-white">Clean Room Standards</h3>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Alphabet Navigation */}
        <nav
          aria-label="Filter products by first letter"
          className="sticky top-[72px] z-40 bg-black/90 backdrop-blur-2xl border-b border-white/10 py-4 shadow-xl"
        >
          <div className="container mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
            {[null, ...LETTERS].map((value) => {
              const enabled = value === null || available.has(value)
              const active = !searching && letter === value
              return (
                <button
                  key={value ?? "all"}
                  type="button"
                  aria-pressed={active}
                  disabled={!enabled}
                  onClick={() => {
                    setLetter(value)
                    onTermChange?.("")
                  }}
                  className={cn(
                    "h-9 min-w-9 px-2 rounded-lg text-sm font-bold transition-colors border",
                    !enabled && "text-white/20 border-transparent cursor-not-allowed",
                    enabled && !active && "text-white border-white/20 bg-black/40 hover:text-cyan-400 hover:border-cyan-500/30",
                    active && "text-black bg-white border-white",
                  )}
                >
                  {value ?? "All"}
                </button>
              )
            })}
          </div>
        </nav>

        {/* Product Listings */}
        <section className="py-10 sm:py-14 px-4 sm:px-6 lg:px-8 bg-black relative min-h-[50vh]">
          <div className="container mx-auto">
            <div className="flex items-baseline justify-between gap-4 mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                {searching ? "Search results" : letter ? `Products: ${letter}` : "All products"}
              </h2>
              <p className="text-white/70 shrink-0" role="status">
                {shown.length} {searching ? (shown.length === 1 ? "result" : "results") : shown.length === 1 ? "product" : "products"}
              </p>
            </div>
            {shown.length > 0 ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                {shown.map((entry) => (
                  <EntryCard key={entry.key} entry={entry} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <h3 className="text-xl font-semibold mb-2 text-white">No products found</h3>
                <p className="text-white/70 mb-6">We may still be able to supply it or make it to order.</p>
                <Link
                  href={`/contact?product=${encodeURIComponent(term.trim())}#message-form`}
                  className="inline-block rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-black hover:bg-white/90"
                >
                  Ask our team
                </Link>
              </div>
            )}
          </div>
        </section>
    </>
  )
}
