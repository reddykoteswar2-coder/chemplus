"use client"

import { useActionState } from "react"
import { loginAction } from "@/app/actions/admin"
import { errorClass, inputClass, primaryButton } from "./styles"

export function LoginForm() {
  const [error, action, pending] = useActionState(loginAction, null)
  return (
    <form action={action} className="space-y-4">
      {error && <p role="alert" className={errorClass}>{error}</p>}
      <label className="block space-y-1.5 text-sm">
        <span>Username</span>
        <input name="username" autoComplete="username" required className={inputClass} />
      </label>
      <label className="block space-y-1.5 text-sm">
        <span>Password</span>
        <input name="password" type="password" autoComplete="current-password" required className={inputClass} />
      </label>
      <button type="submit" disabled={pending} className={`${primaryButton} w-full`}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  )
}
