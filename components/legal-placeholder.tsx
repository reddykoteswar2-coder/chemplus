import Link from "next/link"
import { Footer } from "@/components/footer"
import { Header } from "@/components/header"

export function LegalPlaceholder({ title }: { title: string }) {
  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto max-w-3xl px-4 pt-36 pb-24">
        <h1 className="text-4xl font-bold mb-6">{title}</h1>
        <p className="text-lg text-white/70 leading-relaxed">
          This document is being prepared. For questions in the meantime, please{" "}
          <Link href="/contact#message-form" className="text-cyan-400 underline underline-offset-4 hover:text-cyan-300">
            contact us
          </Link>
          .
        </p>
      </main>
      <Footer />
    </div>
  )
}
