import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Bebas_Neue, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const bebas = Bebas_Neue({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-bebas",
});

export const metadata: Metadata = {
  title: "Transfer Deal or No Deal",
  description:
    "Build a five-man football squad. Pick briefcases, negotiate with the Banker, and rate your transfer window.",
  openGraph: {
    title: "Transfer Deal or No Deal",
    description: "Football squad builder with briefcase picks and banker counter-offers",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={`${inter.variable} ${bebas.variable} min-h-screen bg-zinc-950 font-sans antialiased`}
      >
        {children}
        <Analytics />
      </body>
    </html>
  );
}
