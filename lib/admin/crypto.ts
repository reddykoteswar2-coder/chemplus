import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto"

export const SESSION_HOURS = 8

export function hashPassword(password: string, salt = randomBytes(16).toString("hex")): string {
  return `scrypt:${salt}:${scryptSync(password, salt, 64).toString("hex")}`
}

export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, key] = stored.split(":")
  if (scheme !== "scrypt" || !salt || !key) return false
  return safeEqual(hashPassword(password, salt), stored)
}

const sign = (payload: string, secret: string) => createHmac("sha256", secret).update(payload).digest("base64url")

export function createToken(secret: string, now = Date.now()): string {
  const payload = String(now + SESSION_HOURS * 3600_000)
  return `${payload}.${sign(payload, secret)}`
}

export function isValidToken(token: string | undefined, secret: string, now = Date.now()): boolean {
  const [payload, signature, extra] = token?.split(".") ?? []
  if (!payload || !signature || extra !== undefined) return false
  return safeEqual(signature, sign(payload, secret)) && Number(payload) > now
}
