import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import SilentRefresh from "@/components/SilentRefresh";
import NotificationsShell from "@/components/notifications/NotificationsShell";
import Providers from "./providers";
import "./globals.css";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} - ${SITE_TAGLINE}`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Find trusted moving services across New Zealand, compare quotes, and book your move with ease. Moving Easy connects you with professional movers for a stress-free move.",
  keywords: [
    "moving services",
    "movers NZ",
    "removals New Zealand",
    "moving company",
    "furniture removal",
    "car transport",
    "compare moving quotes",
  ],
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  // Images come from app/opengraph-image.jsx and app/twitter-image.jsx
  openGraph: {
    type: "website",
    locale: "en_NZ",
    siteName: SITE_NAME,
    title: `${SITE_NAME} - ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} - ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en-NZ"
      className={`${inter.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col bg-background text-foreground" suppressHydrationWarning>
        <Providers>
          <SilentRefresh />
          <Toaster position="top-right" richColors closeButton />
          <NotificationsShell>
            <Navbar />
            <main className="flex-1 pt-20 sm:pt-24 lg:pt-28 pb-[calc(4.75rem+env(safe-area-inset-bottom))] md:pb-0">
              {children}
            </main>
            <Footer />
          </NotificationsShell>
        </Providers>
      </body>
    </html>
  );
}
