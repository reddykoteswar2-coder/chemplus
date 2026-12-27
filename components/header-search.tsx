"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Search } from "lucide-react"
import { StatusBadge } from "@/components/status-badge"
import type { SearchEntry } from "@/lib/catalog/search"
import { cn } from "@/lib/utils"

export function HeaderSearch({ className, onNavigate }: { className?: string; onNavigate?: () => void }) {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<SearchEntry[]>([])
  const [open, setOpen] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  useEffect(() => {
    const term = query.trim()
    if (!term) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/products/search?q=${encodeURIComponent(term)}`, { signal: controller.signal })
        if (response.ok) setResults(await response.json())
      } catch {
        // Aborted by the next keystroke, or offline. Pressing Enter still opens the products page.
      }
    }, 200)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", close)
    return () => document.removeEventListener("mousedown", close)
  }, [])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!query.trim()) return
    setOpen(false)
    onNavigate?.()
    router.push(`/products?search=${encodeURIComponent(query.trim())}`)
  }

  const openResult = (href: string) => {
    setOpen(false)
    setQuery("")
    onNavigate?.()
    router.push(href)
  }

  return (
    <div ref={boxRef} className={cn("relative", className)}>
      <form
        role="search"
        onSubmit={submit}
        className="flex items-center border border-white/20 rounded-full overflow-hidden bg-black/30 backdrop-blur-xl shadow-lg hover:border-cyan-500/50 focus-within:border-cyan-400 transition-colors"
      >
        <input
          type="text"
          aria-label="Search by name, CAS or formula"
          placeholder="Name, CAS, formula"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
            if (!e.target.value.trim()) setResults([])
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
          className="min-w-0 flex-1 h-10 pl-4 pr-1 text-sm text-white bg-transparent outline-none placeholder:text-white/50"
        />
        <button
          type="submit"
          aria-label="Search"
          className="h-10 w-10 shrink-0 flex items-center justify-center bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-400"
        >
          <Search className="h-4 w-4" />
        </button>
      </form>

      {open && query.trim() && results.length > 0 && (
        <ul className="absolute top-full right-0 mt-2 w-full sm:w-[22rem] p-2 max-h-[400px] overflow-y-auto bg-black/95 backdrop-blur-2xl border border-white/10 rounded-xl shadow-2xl z-50">
          {results.map((entry) => (
            <li key={entry.key}>
              <button
                type="button"
                onClick={() => openResult(entry.href)}
                className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-white/10 focus-visible:bg-white/10 outline-none group"
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold text-white group-hover:text-cyan-400 min-w-0 break-words">{entry.name}</span>
                  <StatusBadge status={entry.status} />
                </span>
                <span className="flex flex-wrap gap-x-3 mt-1 text-xs text-white/60">
                  {entry.casNo && <span>CAS: {entry.casNo}</span>}
                  {entry.catNo && <span>CP CAT No: {entry.catNo}</span>}
                  {entry.molecularFormula && <span className="break-all">MF: {entry.molecularFormula}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
