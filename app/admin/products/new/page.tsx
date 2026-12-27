import { ProductForm } from "@/components/admin/product-form"
import { requireAdmin } from "@/lib/admin/session"
import { getStore } from "@/lib/catalog/store"

export const dynamic = "force-dynamic"

export default async function NewProductPage() {
  await requireAdmin()
  const { revision } = await getStore().read()
  return <ProductForm product={null} revision={revision} />
}
