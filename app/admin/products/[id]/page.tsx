import { notFound } from "next/navigation"
import { ProductForm } from "@/components/admin/product-form"
import { requireAdmin } from "@/lib/admin/session"
import { getStore } from "@/lib/catalog/store"

export const dynamic = "force-dynamic"

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  const { catalog, revision } = await getStore().read()
  const product = catalog.products.find((p) => p.id === id)
  if (!product) notFound()
  return <ProductForm key={revision} product={product} revision={revision} />
}
