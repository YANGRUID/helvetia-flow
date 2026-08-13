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

export const metadata: Metadata = {
  metadataBase: new URL("https://helvetia-flow.example"),
  title: {
    default: "Helvetia Flow — Treasury Operations",
    template: "%s · Helvetia Flow",
  },
  description:
    "A real-time treasury and transaction operations dashboard for modern finance teams.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
  openGraph: {
    title: "Helvetia Flow — Treasury Operations",
    description:
      "Precise, real-time visibility across liquidity, transactions and approvals.",
    type: "website",
    images: ["/og.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Helvetia Flow — Treasury Operations",
    description:
      "Precise, real-time visibility across liquidity, transactions and approvals.",
    images: ["/og.png"],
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
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
