/**
 * Creates the values for ADMIN_PASSWORD_HASH and SESSION_SECRET.
 * Usage: pnpm admin:hash   (then type the password and press Enter)
 */
import { randomBytes } from "node:crypto"
import { createInterface } from "node:readline"
import { hashPassword } from "../lib/admin/crypto"

const input = createInterface({ input: process.stdin, output: process.stdout })
input.question("New admin password (at least 12 characters): ", (password) => {
  input.close()
  if (password.length < 12) {
    console.error("Too short. Use at least 12 characters.")
    process.exitCode = 1
    return
  }
  console.log(`\nADMIN_PASSWORD_HASH=${hashPassword(password)}`)
  console.log(`SESSION_SECRET=${randomBytes(32).toString("hex")}`)
})
