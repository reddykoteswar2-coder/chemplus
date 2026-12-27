import { Fragment, type ReactNode } from "react"
import Link from "next/link"
import { ArrowRight, MessageSquare } from "lucide-react"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { Field, cardClass } from "@/components/product-field"
import { StatusBadge } from "@/components/status-badge"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { enquiryHref } from "@/lib/catalog/fields"
import type { CatalogItem } from "@/lib/catalog/schema"
import { cn } from "@/lib/utils"

/** Card for an impurity or related item. Links when href is given. */
export function ItemCard({ item, href, id }: { item: CatalogItem; href?: string; id?: string }) {
  const card = (
    <div
      id={id}
      className={cn(
        cardClass,
        "p-6 h-full scroll-mt-28 target:border-cyan-400",
        href && "transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl hover:shadow-cyan-500/20",
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-5">
        <h3 className="text-lg font-bold leading-tight text-white transition-colors group-hover:text-cyan-400 break-words min-w-0">
          {item.name}
        </h3>
        {href && <ArrowRight className="w-5 h-5 shrink-0 text-white/40 group-hover:text-cyan-400" />}
      </div>
      <div className="space-y-3">
        <Field label="CP CAT No" value={item.catNo} />
        <Field label="Molecular Formula" value={item.molecularFormula} />
        <Field label="Molecular Weight" value={item.molecularWeight} />
        <StatusBadge status={item.status} />
      </div>
    </div>
  )
  return href ? (
    <Link href={href} className="block group">
      {card}
    </Link>
  ) : (
    card
  )
}

export function QuoteButton({ item, className }: { item: CatalogItem; className?: string }) {
  return (
    <Link
      href={enquiryHref(item)}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-black shadow-lg transition-colors hover:bg-white/90",
        className,
      )}
    >
      <MessageSquare className="w-4 h-4" />
      Request a quote
    </Link>
  )
}

interface PageShellProps {
  title: string
  description?: string
  /** Links before the current page, starting after Home */
  trail: { href: string; label: string }[]
  children: ReactNode
}

export function ProductPageShell({ title, description, trail, children }: PageShellProps) {
  return (
    <div className="min-h-screen bg-black text-white">
      <Header />
      <main className="pt-20 sm:pt-24">
        <div className="container mx-auto py-4 px-4 sm:px-6 lg:px-8">
          <Breadcrumb>
            <BreadcrumbList>
              {[{ href: "/", label: "Home" }, ...trail].map(({ href, label }) => (
                <Fragment key={href}>
                  <BreadcrumbItem>
                    <BreadcrumbLink asChild className="text-white/70 hover:text-cyan-400">
                      <Link href={href}>{label}</Link>
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator className="text-white/50" />
                </Fragment>
              ))}
              <BreadcrumbItem>
                <span className="text-white">{title}</span>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        <section className="py-8 sm:py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-cyan-500/10 rounded-full blur-3xl animate-pulse"></div>
            <div
              className="absolute bottom-0 left-1/4 w-[600px] h-[600px] bg-teal-500/10 rounded-full blur-3xl animate-pulse"
              style={{ animationDelay: "1.5s" }}
            ></div>
          </div>
          <div className="container mx-auto max-w-6xl relative z-10">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight break-words">{title}</h1>
            {description && (
              <p className="mt-4 max-w-4xl text-lg sm:text-xl text-white/70 leading-relaxed">{description}</p>
            )}
          </div>
        </section>

        {children}
      </main>
      <Footer />
    </div>
  )
}

export function ItemSection({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <section className="py-12 px-4 sm:px-6 lg:px-8">
      <div className="container mx-auto max-w-6xl">
        <h2 className="text-2xl sm:text-3xl font-bold mb-2">{title}</h2>
        <p className="text-white/70 mb-8">{subtitle}</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">{children}</div>
      </div>
    </section>
  )
}

/** Structure on the left, key facts and the quote button on the right. */
export function DetailLayout({ item, structure, children }: { item: CatalogItem; structure: ReactNode; children?: ReactNode }) {
  return (
    <section className="py-8 px-4 sm:px-6 lg:px-8">
      <div className="container mx-auto max-w-6xl grid lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 min-w-0 space-y-8">
          <div className={cn(cardClass, "p-6 sm:p-8")}>
            <h2 className="text-xl font-bold mb-6">Chemical Structure</h2>
            {structure}
          </div>
          {children}
        </div>
        <aside className={cn(cardClass, "p-6 sm:p-8 lg:sticky lg:top-24")}>
          <h2 className="text-xl font-bold mb-6 break-words">Product Information</h2>
          <div className="space-y-4">
            <Field label="CAS No" value={item.casNo} />
            <Field label="Molecular Formula" value={item.molecularFormula} />
            <Field label="Molecular Weight" value={item.molecularWeight} />
            <Field label="CP CAT No" value={item.catNo} />
            {item.hsnCode && <Field label="HSN Code" value={item.hsnCode} />}
            {item.countryOfOrigin && <Field label="Country of Origin" value={item.countryOfOrigin} />}
            {item.shippingTemperature && <Field label="Shipping Temperature" value={item.shippingTemperature} />}
            <div>
              <p className="text-xs text-white/60 uppercase tracking-wide mb-2">Status</p>
              <StatusBadge status={item.status} />
            </div>
            <QuoteButton item={item} className="w-full mt-2" />
          </div>
        </aside>
      </div>
    </section>
  )
}

export function TextDetails({ item }: { item: CatalogItem }) {
  const details = [
    { label: "Synonym", value: item.synonym },
    { label: "IUPAC Name", value: item.iupacName },
    { label: "SMILES", value: item.smiles, mono: true },
  ].filter((detail) => detail.value)
  if (!details.length) return null
  return (
    <div className={cn(cardClass, "p-6 sm:p-8 space-y-6")}>
      <h2 className="text-xl font-bold">Description</h2>
      {details.map(({ label, value, mono }) => (
        <div key={label}>
          <p className="text-sm text-white/60 uppercase tracking-wide mb-2">{label}</p>
          <p className={cn("text-sm text-white/80 leading-relaxed break-words", mono && "font-mono text-xs break-all")}>{value}</p>
        </div>
      ))}
    </div>
  )
}
