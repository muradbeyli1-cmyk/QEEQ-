import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Source_Serif_4, Source_Sans_3, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Shell } from "@/components/shell";

const serif = Source_Serif_4({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-source-serif",
  display: "swap",
});
const sans = Source_Sans_3({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "600", "700"],
  variable: "--font-source-sans",
  display: "swap",
});
const mono = JetBrains_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "700"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "İkinci Nəfəs Psixologiya Mərkəzi — QEEG Analiz Sistemi",
  description:
    "19 kanallı EEG simulyatoru, .edf/.csv analizi, 2D beyin xəritələri və rəsmi QEEG neyro-analiz hesabatı.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="az" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body className="min-h-screen antialiased">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
