import { requireAdmin } from "@/lib/admin/session"
import { getStore } from "@/lib/catalog/store"

export async function GET() {
  await requireAdmin()
  const { catalog } = await getStore().read()
  return new Response(`${JSON.stringify(catalog, null, 2)}\n`, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="chemplus-products-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  })
}
