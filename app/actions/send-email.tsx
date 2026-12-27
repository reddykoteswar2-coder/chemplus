"use server"

import { Resend } from "resend"
import { z } from "zod"
import { config } from "@/lib/config"
import { CONTACT_FORM } from "@/lib/constants"
import {
  generateContactEmailTemplate,
  generateContactEmailSubject,
  getEmailConfig,
} from "@/lib/email"
import { clientIp, isRateLimited } from "@/lib/rate-limit"

const contactSchema = z.object({
  // Goes into the email subject, so it must stay on one line
  fullName: z
    .string()
    .trim()
    .min(1, "Enter your name")
    .max(CONTACT_FORM.MAX_NAME_LENGTH, "Your name is too long")
    .transform((value) => value.replace(/\s+/g, " ")),
  email: z.string().trim().max(CONTACT_FORM.MAX_EMAIL_LENGTH).pipe(z.email("Enter a valid email address")),
  phone: z.string().trim().max(CONTACT_FORM.MAX_PHONE_LENGTH, "Your phone number is too long"),
  message: z
    .string()
    .trim()
    .min(1, "Enter a message")
    .max(CONTACT_FORM.MAX_MESSAGE_LENGTH, "Your message is too long"),
  website: z.string().optional(),
})

export async function sendContactEmail(input: unknown) {
  try {
    const parsed = contactSchema.safeParse(input)
    if (!parsed.success) return { success: false, error: parsed.error.issues[0].message }
    const { website, ...data } = parsed.data
    // Look successful to bots so they do not adapt
    if (website) return { success: true }
    if (isRateLimited(`contact:${await clientIp()}`, 5, 60 * 60_000)) {
      return { success: false, error: "Too many messages. Please try again later or call us." }
    }

    if (!config.resendApiKey) {
      console.error("RESEND_API_KEY is not configured")
      return { success: false, error: "Email service is not configured" }
    }
    // Created per request so a missing key doesn't crash the build or module load
    const resend = new Resend(config.resendApiKey)
    const emailConfig = getEmailConfig()
    
    // This will send from configured email, and replies go to the visitor's email
    const result = await resend.emails.send({
      from: emailConfig.from,
      to: emailConfig.to,
      replyTo: data.email,
      subject: generateContactEmailSubject(data.fullName),
      html: generateContactEmailTemplate(data),
    })

    if (result.error) {
      console.error("Resend error:", result.error)
      return { success: false, error: "Failed to send email" }
    }

    return { success: true }
  } catch (error) {
    console.error("Email error:", error)
    return { success: false, error: "An error occurred while sending the email" }
  }
}
