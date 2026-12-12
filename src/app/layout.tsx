import type { Metadata, Viewport } from "next";
import { Inter_Tight } from "next/font/google";
import { SignedOutCleanup } from "@/components/common/SignedOutCleanup";
import { ACCENT_SCRIPT } from "@/lib/accent";
import { BRAND_NAME, SEO_DESCRIPTION, SEO_TITLE, SITE_URL } from "@/lib/brand";
import "./globals.css";

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Always the real domain, so canonical links and the preview card never point at a Vercel URL.
  metadataBase: new URL(SITE_URL),
  title: { default: SEO_TITLE, template: `%s · ${BRAND_NAME}` },
  description: SEO_DESCRIPTION,
  applicationName: BRAND_NAME,
  // The image itself is app/opengraph-image.tsx.
  openGraph: { type: "website", siteName: BRAND_NAME, title: SEO_TITLE, description: SEO_DESCRIPTION },
  twitter: { card: "summary_large_image", title: SEO_TITLE, description: SEO_DESCRIPTION },
};

export const viewport: Viewport = {
  themeColor: "#000000",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The accent script sets a style on <html> before hydration.
    <html lang="en" className={`${interTight.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: ACCENT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-black text-white">
        {children}
        <SignedOutCleanup />
      </body>
    </html>
  );
}
