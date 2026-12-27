import type { Metadata } from "next"
import { Suspense } from "react"
import { AnimatedBlobBackground } from "@/components/animated-blob-background"
import { Footer } from "@/components/footer"
import { Header } from "@/components/header"
import { CatalogView, ProductsCatalog } from "@/components/products-catalog"
import { getSearchIndex } from "@/lib/catalog"

export const revalidate = 300

export const metadata: Metadata = {
  title: "Peptide Product Catalog",
  description:
    "Peptide APIs, reference standards and impurities from ChemPlus Pharma. Search by name, CAS number, molecular formula or impurity.",
}

export default async function ProductsPage() {
  const index = await getSearchIndex()
  return (
    <div className="min-h-screen bg-black text-white relative">
      <AnimatedBlobBackground intensity="medium" />
      <Header />
      <main className="pt-20 sm:pt-24">
        {/* The fallback is the full list, so the page has its products before scripts run */}
        <Suspense fallback={<CatalogView index={index} term="" />}>
          <ProductsCatalog index={index} />
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}
