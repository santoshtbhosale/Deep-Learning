import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CAP AI — तुमच्या प्रवेशासाठी योग्य कॉलेज निवडण्यास मदत",
  description: "तुमचे गुण आणि आवडीनुसार तुमच्यासाठी योग्य कॉलेज शोधा आणि कोणते कॉलेज आधी ठेवायचे ते AI कडून जाणून घ्या.",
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
    <html lang="mr">
      <body className="font-serif antialiased">{children}</body>
    </html>
  );
}
