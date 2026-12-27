import Link from "next/link"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"

export default function NotFound() {
  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <Header />
      <main className="flex-1 pt-40 pb-24 px-4 text-center">
        <h1 className="text-4xl sm:text-5xl font-bold mb-4">Page not found</h1>
        <p className="text-lg text-white/70 mb-8">This page or product does not exist, or its address has changed.</p>
        <Link href="/products" className="inline-block rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-black hover:bg-white/90">
          View all products
        </Link>
      </main>
      <Footer />
    </div>
  )
}
