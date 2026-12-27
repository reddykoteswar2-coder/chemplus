"use client"

import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Menu, Phone } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { usePathname } from "next/navigation"
import { AlternatingReveal } from "@/components/alternating-reveal"
import { HeaderSearch } from "@/components/header-search"

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const pathname = usePathname()

  const isActive = (path: string) => pathname === path

  return (
    <header className="fixed top-0 w-full z-50">
      <div className="bg-black/40 backdrop-blur-2xl border-b border-white/10 relative">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 relative z-10">
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Company Name with Animation */}
            <Link href="/" className="flex items-center gap-3 flex-shrink-0 w-fit min-w-[200px] xl:min-w-[230px] group relative z-10">
              <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white overflow-hidden shrink-0">
                <img src="/chemplus-logo-mark.png" alt="ChemPlus Pharma logo" className="w-full h-full object-contain" />
              </span>
              <span className="flex flex-col">
              <AlternatingReveal
                topText="ChemPlus Pharma"
                bottomText="Private Limited"
                delay={0}
                charDelay={280}
                loopDelay={2000}
                topColor="text-white"
                bottomColor="text-cyan-400"
              />
              </span>
            </Link>

            {/* Desktop Navigation - Centered */}
            <nav className="hidden lg:flex items-center justify-center gap-1 xl:gap-2 flex-1 bg-black/30 backdrop-blur-xl rounded-full px-3 py-2 border border-white/10">
              {[
                { href: "/", label: "Home" },
                { href: "/about", label: "About" },
                { href: "/products", label: "Products" },
                { href: "/services", label: "Services" },
                { href: "/contact", label: "Contact" },
              ].map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={isActive(href) ? "page" : undefined}
                  className={`px-3 xl:px-5 py-2 text-sm font-medium rounded-full transition-all duration-300 whitespace-nowrap relative ${
                    isActive(href)
                      ? "bg-cyan-500/20 text-cyan-400 shadow-lg shadow-cyan-500/20 border border-cyan-400/30"
                      : "text-white/70 hover:text-cyan-400 hover:bg-cyan-500/10"
                  }`}
                >
                  {label}
                </Link>
              ))}
            </nav>

            {/* Phone Number and Search Bar - Right aligned */}
            <div className="hidden lg:flex items-center gap-4 flex-shrink-0 ml-auto">
              <a href="tel:+918074814132" className="hidden xl:flex items-center gap-2 text-white/80 hover:text-cyan-400 transition-colors duration-300 whitespace-nowrap">
                <Phone className="h-4 w-4" />
                <span className="text-sm font-medium">+91 8074814132</span>
              </a>
              <HeaderSearch className="w-52 xl:w-56" />
            </div>

            {/* Tablet search. On phones the search is inside the menu. */}
            <HeaderSearch className="hidden sm:block lg:hidden ml-auto w-56 md:w-72" />

            {/* Mobile Menu Button */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Open menu" className="lg:hidden max-sm:ml-auto text-white hover:bg-white/10 rounded-xl">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="right"
                className="w-[80vw] sm:w-[300px] p-0 bg-black/95 backdrop-blur-2xl border-l border-white/10"
              >
                <div className="flex flex-col h-full">
                  <div className="px-6 py-5 border-b border-white/10 bg-black/40 backdrop-blur-sm">
                    <SheetTitle className="font-bold text-lg text-cyan-400">Menu</SheetTitle>
                  </div>
                  <div className="px-6 py-4 border-b border-white/10">
                    <a href="tel:+918074814132" className="flex items-center gap-2 text-white/80 hover:text-cyan-400 transition-colors duration-300">
                      <Phone className="h-4 w-4" />
                      <span className="text-sm font-medium">+91 8074814132</span>
                    </a>
                  </div>
                  <div className="sm:hidden px-4 py-4 border-b border-white/10">
                    <HeaderSearch onNavigate={() => setMobileMenuOpen(false)} />
                  </div>
                  <nav className="flex flex-col gap-2 p-4 overflow-y-auto flex-1">
                    {[
                      { href: "/", label: "Home" },
                      { href: "/about", label: "About" },
                      { href: "/products", label: "Products" },
                      { href: "/services", label: "Services" },
                      { href: "/contact", label: "Contact" },
                    ].map(({ href, label }) => (
                      <Link
                        key={href}
                        href={href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`px-4 py-3.5 rounded-xl font-medium transition-all duration-300 ${
                          isActive(href)
                            ? "bg-white/10 text-cyan-400 border-l-2 border-cyan-400 shadow-lg shadow-cyan-500/10"
                            : "text-white/70 hover:bg-white/5 hover:text-white"
                        }`}
                      >
                        {label}
                      </Link>
                    ))}
                  </nav>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  )
}
