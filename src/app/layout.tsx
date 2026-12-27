import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import AuthProvider from "@/components/AuthProvider";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { SITE_URL, SITE_DESCRIPTION, SITE_TITLE } from "@/lib/site";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: "%s｜ZJ Card 奇蹟卡" },
  description: SITE_DESCRIPTION,
  applicationName: "ZJ Card 奇蹟卡",
  authors: [{ name: "JZC Design", url: "https://dc.jzc.tw" }],
  creator: "JZC Design",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "ZJ Card",
  },
  icons: {
    icon: "/logo.png?v=2.32.0",
    apple: "/logo.png?v=2.32.0",
    shortcut: "/favicon.ico?v=2.32.0",
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "ZJ Card 奇蹟卡｜實體禮物卡雲端卡包",
    description: "掃描 7-11 禮物卡條碼存到手機（全家即將開放），加密同步到你的 Google Drive。股東紀念品禮物卡也能一次轉成雲端版本。",
    url: SITE_URL,
    siteName: "ZJ Card 奇蹟卡",
    locale: "zh_TW",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "ZJ Card 奇蹟卡｜實體禮物卡雲端卡包",
    description: "掃描 7-11 禮物卡條碼存到手機（全家即將開放），加密同步到你的 Google Drive。",
  },
  verification: {
    google: "google2724af9db4dd6e10",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#34DA4F" },
    { media: "(prefers-color-scheme: dark)", color: "#1e293b" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-TW"
      className={`${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AuthProvider>{children}</AuthProvider>
        <SpeedInsights />
      </body>
    </html>
  );
}
