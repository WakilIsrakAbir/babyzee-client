import type { Metadata } from "next";
import "./globals.css";
import { StoreProvider } from "./lib/store";

export const metadata: Metadata = {
  title: "Babyzee BD — Authentic Baby Care, Newborn Essentials & Retail POS",
  description:
    "100% authentic newborn essentials, baby clothing, diapers, blankets, toys & mom care in Bangladesh.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="light" className="h-full scroll-smooth antialiased">
      <body className="min-h-full bg-white font-sans text-zinc-900 selection:bg-rose-100 selection:text-rose-900">
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
