import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://paywithverigate.com";
const DESCRIPTION =
  "VeriGate checks the payer's A-Pass and the asset's rules before a stablecoin payment settles on Monad, and writes a Travel Rule receipt for every one.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "VeriGate: stablecoin payments that check who is paying",
    template: "%s · VeriGate",
  },
  description: DESCRIPTION,
  applicationName: "VeriGate",
  keywords: [
    "VeriGate",
    "Pay with VeriGate",
    "compliance-first payments",
    "stablecoin payments",
    "A-Pass",
    "A-Token",
    "Cleanverse",
    "Monad",
    "Travel Rule",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "VeriGate",
    title: "VeriGate: stablecoin payments that check who is paying",
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "VeriGate: stablecoin payments that check who is paying",
    description: DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
