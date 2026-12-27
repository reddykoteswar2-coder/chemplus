import { headers } from "next/headers"

/**
 * Simple in-memory limiter. Counts are per server instance and reset on restart, so on serverless
 * hosting it slows abuse down rather than stopping it. Use the host's firewall for a hard limit.
 */
const hits = new Map<string, number[]>()

export function isRateLimited(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  if (hits.size > 5000) hits.clear()
  const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs)
  if (recent.length >= limit) {
    hits.set(key, recent)
    return true
  }
  hits.set(key, [...recent, now])
  return false
}

export async function clientIp(): Promise<string> {
  const list = await headers()
  return list.get("x-forwarded-for")?.split(",")[0].trim() || list.get("x-real-ip") || "unknown"
}
