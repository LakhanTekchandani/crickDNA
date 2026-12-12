"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "@/components/auth/Session";
import { cn } from "@/lib/utils";
import { Menu, X, ArrowUpRight } from "lucide-react";

interface NavItem {
  name: string;
  href: string;
}

const navItems: NavItem[] = [
  { name: "Home", href: "/" },
  { name: "Training", href: "/training" },
  { name: "About", href: "/about" },
  { name: "Contact", href: "/contact" },
];

export const GooeyNav: React.FC = () => {
  const toggle = useRef<HTMLButtonElement>(null);
  const { user, authenticate } = useSession();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState(false);

  async function logout() {
    setLoggingOut(true);
    setLogoutError(false);
    try {
      await authenticate("logout");
      setMobileOpen(false);
    } catch {
      setLogoutError(true);
    } finally {
      setLoggingOut(false);
    }
  }

  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 56rem)");
    const closeOnDesktop = () => { if (desktop.matches) setMobileOpen(false); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <>
      <header
        onBlur={e => {
          if (!e.currentTarget.contains(e.relatedTarget)) setMobileOpen(false);
        }}
        onKeyDown={e => {
          if (mobileOpen && e.key === "Escape") {
            setMobileOpen(false);
            toggle.current?.focus();
          }
        }}
        className={cn("fixed inset-x-0 top-0 z-40 border-b px-[5vw] transition-colors", pathname === "/" && !scrolled && !mobileOpen ? "hero-nav border-white/20 bg-black/20 text-white py-3" : "border-[#d0cec4] bg-[#faf8f2] text-[#171c19] py-2")}
      >
        <div className="mx-auto flex max-w-[82rem] items-center justify-between">
          <Link href="/" className="inline-flex min-h-11 items-center text-[1.65rem] font-extrabold tracking-[-.035em]">
            Crick<span className="italic text-[#982d2c]">DNA</span>
          </Link>
          <nav className="hidden items-center gap-7 min-[56rem]:flex" aria-label="Primary">
            {navItems.map(item => (
              <Link key={item.href} href={item.href} aria-current={pathname === item.href ? "page" : undefined}
                className="py-3 text-sm font-semibold hover:text-[#982d2c] aria-[current=page]:underline aria-[current=page]:underline-offset-8">
                {item.name}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2 sm:gap-4">
            {user ? (
              <>
              <Link href="/dashboard" className="hidden min-h-11 items-center text-sm font-semibold hover:text-[#982d2c] min-[56rem]:inline-flex">Dashboard</Link>
              <button onClick={logout} disabled={loggingOut} title={user.email}
                className="min-h-11 px-2 text-sm font-semibold hover:text-[#982d2c]">
                {loggingOut ? "Logging out…" : "Logout"}
              </button>
              </>
            ) : (
              <Link href="/login" className="inline-flex min-h-11 items-center rounded-md border border-[#bdbdb3] px-3 text-sm font-semibold hover:border-[#982d2c] hover:text-[#982d2c]">
                Login
              </Link>
            )}
          <Link href="/assessment" className="hidden items-center gap-2 rounded-md bg-[#222923] px-4 py-3 text-sm font-bold text-white min-[56rem]:inline-flex">
            Find my program <ArrowUpRight size={16} />
          </Link>
        {/* Mobile Menu Trigger */}
          <button
            ref={toggle}
            aria-controls="mobile-navigation"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(open => !open)}
            className="min-[56rem]:hidden relative p-2.5 border border-[#aaa99e] focus-visible:outline-2 focus-visible:outline-emerald-300"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-6 h-6 text-[#ba5148]" /> : <Menu className="w-6 h-6" />}
          </button>
          </div>
        </div>
        {logoutError && <p role="alert" className="text-center text-sm text-[#982d2c]">Logout failed. Check your connection and retry.</p>}

        {/* Mobile Navigation Drawer */}
        <nav id="mobile-navigation" aria-label="Mobile" hidden={!mobileOpen} className="min-[56rem]:hidden absolute top-full inset-x-0 bg-[#202722] backdrop-blur-xl border-b border-slate-800 p-6 space-y-4 shadow-2xl animate-in slide-in-from-top-4 duration-200">
            <div className="flex flex-col space-y-2">
              {[...navItems, ...(user ? [{ name: "Dashboard", href: "/dashboard" }] : []), { name: "Find my program", href: "/assessment" }].map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "px-4 py-3 rounded-xl text-base font-semibold transition-colors flex items-center justify-between",
                      isActive
                        ? "bg-white text-[#202722]"
                        : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
                    )}
                  >
                    <span>{item.name}</span>
                    {isActive && <span className="w-2 h-2 rounded-full bg-[#982d2c]" />}
                  </Link>
                );
              })}
            </div>
          </nav>
      </header>
    </>
  );
};
