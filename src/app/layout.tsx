import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MeditationProvider from "@/components/MeditationProvider";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import TalentPopup from "@/components/TalentPopup";
import { church } from "@/data/church";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: church.name, template: `%s | ${church.name}` },
  description: `${church.fullName} — ${church.description}`,
  // 스마트폰 홈 화면에 추가 (PWA)
  manifest: "/manifest.json",
  applicationName: church.name,
  appleWebApp: { capable: true, title: church.name, statusBarStyle: "default" },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#237aa3",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="flex min-h-screen flex-col">
        <MeditationProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </MeditationProvider>
        <TalentPopup />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
