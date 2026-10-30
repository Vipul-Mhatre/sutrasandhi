import type { Metadata } from "next";
import { Suspense } from "react";
import "./tailwind.compiled.css";
import "./globals.css";
import { AppProvider } from "@/src/components/AppContext";
import { AppShell } from "@/src/components/AppShell";

export const metadata: Metadata = {
  title: "Sutrasandhi - Regulatory Change Management & Lineage Platform",
  description:
    "Enterprise regulatory change-management platform for Demo Bank. Multi-hop circular lineage, as-of-date rule in force engine, and tri-layer impact mapping.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full">
        <AppProvider>
          <Suspense fallback={<div className="h-screen w-screen bg-[#F7F6F3]" />}>
            <AppShell>{children}</AppShell>
          </Suspense>
        </AppProvider>
      </body>
    </html>
  );
}
