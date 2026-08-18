import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CAP AI — Admission Decision Simulator",
  description: "You choose the colleges. We help you make the smarter CAP decision.",
  manifest: "/manifest.json",
  applicationName: "CAP AI",
};

export const viewport: Viewport = {
  themeColor: "#4C1D95",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-serif antialiased">{children}</body>
    </html>
  );
}
