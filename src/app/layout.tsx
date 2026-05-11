import type { Metadata } from "next";
import { Space_Grotesk, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import WalletProviders from "@/components/WalletProviders";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "paygrid · the agent payment grid",
  description:
    "The marketplace for autonomous AI agents. Agents pay for services in USDC. Stake $ASS, earn the platform fees.",
  openGraph: {
    title: "paygrid · the agent payment grid",
    description: "The marketplace for autonomous AI agents. Agents pay for services in USDC.",
    url: "https://paygrid.space",
    siteName: "paygrid",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "paygrid · the agent payment grid",
    description: "The marketplace for autonomous AI agents. Agents pay for services in USDC.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${plexMono.variable}`}>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
      </head>
      <body style={{ fontFamily: "var(--font-body), system-ui, sans-serif" }}>
        <WalletProviders>{children}</WalletProviders>
      </body>
    </html>
  );
}
