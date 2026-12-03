"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 48rem)");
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
        className={cn("fixed inset-x-0 top-0 z-40 border-b border-[#d0cec4] bg-[#faf8f2] px-[5vw] text-[#171c19]", scrolled ? "py-2" : "py-3")}
      >
        <div className="mx-auto flex max-w-[82rem] items-center justify-between">
          <Link href="/" className="inline-flex min-h-11 items-center text-[1.65rem] font-extrabold tracking-[-.035em]">
            Crick<span className="italic text-[#982d2c]">DNA</span>
          </Link>
          <nav className="hidden items-center gap-7 md:flex" aria-label="Primary">
            {navItems.map(item => (
              <Link key={item.href} href={item.href} aria-current={pathname === item.href ? "page" : undefined}
                className="py-3 text-sm font-semibold hover:text-[#982d2c] aria-[current=page]:underline aria-[current=page]:underline-offset-8">
                {item.name}
              </Link>
            ))}
          </nav>
          <Link href="/assessment" className="hidden items-center gap-2 rounded-md bg-[#222923] px-4 py-3 text-sm font-bold text-white md:inline-flex">
            Find my program <ArrowUpRight size={16} />
          </Link>
        {/* Mobile Menu Trigger */}
          <button
            ref={toggle}
            aria-controls="mobile-navigation"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(open => !open)}
            className="md:hidden relative p-2.5 text-[#171c19] border border-[#aaa99e] focus-visible:outline-2 focus-visible:outline-emerald-300"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-6 h-6 text-[#ba5148]" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Navigation Drawer */}
        <nav id="mobile-navigation" aria-label="Mobile" hidden={!mobileOpen} className="md:hidden absolute top-full inset-x-0 bg-[#202722] backdrop-blur-xl border-b border-slate-800 p-6 space-y-4 shadow-2xl animate-in slide-in-from-top-4 duration-200">
            <div className="flex flex-col space-y-2">
              {navItems.map((item) => {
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
