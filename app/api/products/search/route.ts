import { NextResponse, type NextRequest } from "next/server"
import { getSearchIndex } from "@/lib/catalog"
import { searchIndex } from "@/lib/catalog/search"

export async function GET(request: NextRequest) {
  const query = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 200)
  return NextResponse.json(searchIndex(await getSearchIndex(), query, 8))
}
