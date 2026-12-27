import { redirect } from "next/navigation"
import { LoginForm } from "@/components/admin/login-form"
import { isAdminConfigured, isSignedIn } from "@/lib/admin/session"

export const dynamic = "force-dynamic"

export default async function LoginPage() {
  if (await isSignedIn()) redirect("/admin/products")
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4">
      <h1 className="mb-6 text-2xl font-bold">ChemPlus admin</h1>
      {isAdminConfigured() ? (
        <LoginForm />
      ) : (
        <p className="text-white/70">
          Admin login is not set up. Add ADMIN_USERNAME, ADMIN_PASSWORD_HASH and SESSION_SECRET to the server
          environment. The README explains how.
        </p>
      )}
    </main>
  )
}
