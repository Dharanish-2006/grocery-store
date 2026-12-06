import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { GeistSerif } from "geist/font/serif/variable";
import "./globals.css";

export const metadata: Metadata = {
  title: "Neighbourhood Grocer",
  description: "Order your groceries online: store pickup or delivery.",
};

// Geist is self-hosted by the geist package: no requests to Google Fonts.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable} ${GeistSerif.variable}`}
    >
      <body className="min-h-[100dvh] bg-paper text-ink">{children}</body>
    </html>
  );
}
