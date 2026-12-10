"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  Users,
  Activity,
  Map,
  FileText,
  Terminal,
  Database,
} from "lucide-react";

const NAV = [
  { href: "/", label: "İdarə Paneli", icon: Activity },
  { href: "/patients", label: "Pasientlər", icon: Users },
  { href: "/analyze", label: "Yeni Analiz / Simulyator", icon: Map },
  { href: "/results", label: "Nəticələr və Xəritələr", icon: FileText },
  { href: "/report", label: "Detallı PDF Hesabat", icon: FileText },
  { href: "/setup", label: "Quraşdırma / Təlimat", icon: Terminal },
];

export function Mark({ size = 34, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M20 3.2c8.7 0 15.7 6.5 15.7 14.8 0 5.2-2.6 8.6-5.3 11.3-1.4 1.4-2.2 2.5-2.4 4.3-.2 1.7-1.2 2.9-3.2 2.9h-6.6c-2 0-3-1.2-3.2-2.9-.2-1.8-1-2.9-2.4-4.3C7.1 26.6 4.3 23.2 4.3 18 4.3 9.7 11.3 3.2 20 3.2Z"
        stroke="currentColor"
        strokeWidth="2.1"
      />
      <path
        d="M8.6 19.2c2.3 0 2.8-6.1 5.2-6.1 2.3 0 2.8 9.5 5.2 9.5 2.3 0 2.8-6.7 5.2-6.7 1.5 0 2.4 2.1 3.2 3.1"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <circle cx="20" cy="3.2" r="1.6" fill="currentColor" />
    </svg>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const active = (href: string) =>
    href === "/" ? path === "/" : path.startsWith(href);

  return (
    <div className="min-h-screen lg:flex">
      {/* Sol naviqasiya paneli — amplifier paneli */}
      <aside className="no-print shrink-0 border-b border-black/40 bg-ink text-paper lg:sticky lg:top-0 lg:h-screen lg:w-[216px] lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-3 px-5 py-4 lg:block lg:py-6">
          <span className="text-breath-lt">
            <Mark size={36} />
          </span>
          <div className="lg:mt-3">
            <div className="font-display text-[15px] leading-tight font-bold tracking-tight text-paper">
              İkinci Nəfəs
            </div>
            <div className="micro text-slate-2">Psixologiya Mərkəzi</div>
          </div>
        </div>

        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:mt-4 lg:block lg:space-y-0.5 lg:overflow-visible lg:px-3 lg:pb-0">
          {NAV.map((item) => {
            const Icon = item.icon;
            const on = active(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex shrink-0 items-center gap-2.5 px-3 py-2.5 text-[13px] font-semibold whitespace-nowrap transition-colors ${
                  on
                    ? "bg-breath/25 text-paper shadow-[inset_2px_0_0_0_var(--color-breath-lt)]"
                    : "text-slate-2 hover:bg-white/5 hover:text-paper"
                }`}
              >
                <Icon size={15} strokeWidth={2} className={on ? "text-breath-lt" : ""} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden px-5 py-6 lg:block">
          <div className="border-t border-white/10 pt-4">
            <div className="micro text-slate-2">Yerli Baza</div>
            <div className="mt-1.5 flex items-center gap-2 text-[12px] text-paper/80">
              <Database size={13} className="text-breath-lt" />
              PostgreSQL · Drizzle
            </div>
            <div className="mt-1 text-[11px] text-slate-2">19 kanal · 10-20 sistemi</div>
            <div className="mt-1 text-[11px] text-slate-2">0.5–45 Hz · Notch 50 Hz</div>
          </div>
        </div>
      </aside>

      {/* İş sahəsi */}
      <div className="min-w-0 flex-1">
        <header className="no-print sticky top-0 z-30 border-b border-rule bg-paper/95 backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 lg:px-8">
            <div>
              <div className="micro">QEEG Analiz Sistemi</div>
              <h1 className="font-display text-[17px] leading-tight font-bold tracking-tight lg:text-[19px]">
                İkinci Nəfəs Psixologiya Mərkəzi — QEEG Analiz Sistemi
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <span className="tnum hidden text-[11px] text-slate sm:inline">
                {new Date().toLocaleDateString("az-AZ", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </span>
              <Link href="/analyze" className="btn btn-primary">
                Yeni Analiz
              </Link>
            </div>
          </div>
        </header>
        <main className="px-5 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
