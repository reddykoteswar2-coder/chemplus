import assert from "node:assert/strict"
import { test } from "node:test"
import { createToken, hashPassword, isValidToken, SESSION_HOURS, verifyPassword } from "../lib/admin/crypto"
import { isRateLimited } from "../lib/rate-limit"

test("passwords", () => {
  const stored = hashPassword("correct horse battery")
  assert.ok(verifyPassword("correct horse battery", stored))
  assert.ok(!verifyPassword("wrong", stored))
  assert.ok(!verifyPassword("anything", ""))
  assert.ok(!verifyPassword("", "scrypt::"))
})

test("session tokens expire and cannot be changed", () => {
  const now = Date.now()
  const token = createToken("secret", now)
  assert.ok(isValidToken(token, "secret", now))
  assert.ok(!isValidToken(token, "other", now))
  assert.ok(!isValidToken(token, "secret", now + SESSION_HOURS * 3600_000 + 1))
  const [expiry, signature] = token.split(".")
  assert.ok(!isValidToken(`${Number(expiry) + 1000}.${signature}`, "secret", now))
  for (const bad of [undefined, "", ".", "abc", `${token}.x`]) assert.ok(!isValidToken(bad, "secret", now))
})

test("rate limit", () => {
  const results = [0, 1, 2, 3].map((i) => isRateLimited("k", 3, 1000, i))
  assert.deepEqual(results, [false, false, false, true])
  assert.ok(!isRateLimited("k", 3, 1000, 1100))
})
