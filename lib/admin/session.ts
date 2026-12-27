import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { createToken, isValidToken, safeEqual, SESSION_HOURS, verifyPassword } from "./crypto"

const COOKIE = "chemplus_admin"

/** Null unless every login variable is set, in which case the admin area stays closed. */
function credentials() {
  const { ADMIN_USERNAME, ADMIN_PASSWORD_HASH, SESSION_SECRET } = process.env
  if (!ADMIN_USERNAME || !ADMIN_PASSWORD_HASH || !SESSION_SECRET || SESSION_SECRET.length < 32) return null
  // Including the password hash signs everyone out when the password changes
  return { username: ADMIN_USERNAME, passwordHash: ADMIN_PASSWORD_HASH, secret: `${SESSION_SECRET}:${ADMIN_PASSWORD_HASH}` }
}

export const isAdminConfigured = () => credentials() !== null

export async function isSignedIn(): Promise<boolean> {
  const config = credentials()
  return config !== null && isValidToken((await cookies()).get(COOKIE)?.value, config.secret)
}

/** Call first in every admin page, action and route. */
export async function requireAdmin(): Promise<void> {
  if (!(await isSignedIn())) redirect("/admin/login")
}

export async function signIn(username: string, password: string): Promise<boolean> {
  const config = credentials()
  if (!config) return false
  // Always check both, so a wrong username takes as long as a wrong password
  const passwordOk = verifyPassword(password, config.passwordHash)
  if (!safeEqual(username, config.username) || !passwordOk) return false
  ;(await cookies()).set(COOKIE, createToken(config.secret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  })
  return true
}

export async function signOut(): Promise<void> {
  ;(await cookies()).delete(COOKIE)
}
