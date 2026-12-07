import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import Header from "@/components/Header/Header";
import ThemeProvider from "@/components/ThemeProvider";
import WhatsAppButton from "@/components/WhatsAppButton/WhatsAppButton";
import HideOnAdmin from "@/components/HideOnAdmin";
import { getPageMetadata, toNextMetadata, SITE_URL } from "@/lib/seo/metadata";
import { getTravelAgencySchema } from "@/lib/seo/structuredData";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const homeMeta = getPageMetadata("home");
export const metadata: Metadata = {
  ...toNextMetadata(homeMeta),
  metadataBase: new URL(SITE_URL),
  icons: { icon: "/favicon.ico" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const travelAgencyJsonLd = getTravelAgencySchema();

  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-white text-[#0F172A]`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(travelAgencyJsonLd) }}
        />
        <AppRouterCacheProvider>
          <ThemeProvider>
            <HideOnAdmin>
              <Header />
            </HideOnAdmin>
            <main id="main-content">{children}</main>
            <HideOnAdmin>
              <WhatsAppButton />
            </HideOnAdmin>
          </ThemeProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
