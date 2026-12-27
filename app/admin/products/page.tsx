import { AdminProductList } from "@/components/admin/product-list"
import { requireAdmin } from "@/lib/admin/session"
import { productWarnings } from "@/lib/catalog/checks"
import { getStore } from "@/lib/catalog/store"

export const dynamic = "force-dynamic"

export default async function AdminProductsPage() {
  await requireAdmin()
  const store = getStore()
  const { catalog, revision } = await store.read()
  const rows = catalog.products.map((product) => ({
    id: product.id,
    name: product.name,
    casNo: product.casNo,
    status: product.status,
    impurities: product.impurities.length,
    related: product.related.length,
    warnings: productWarnings(product, catalog),
  }))
  return <AdminProductList rows={rows} revision={revision} readOnly={store.kind === "bundled"} />
}
