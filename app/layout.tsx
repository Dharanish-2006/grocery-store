import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Neighbourhood Grocer",
  description: "Order your groceries online: store pickup or delivery.",
};

// System font stack on purpose: no requests to Google Fonts (a GDPR concern in
// the EU) and one less thing that can slow down or break the page.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
