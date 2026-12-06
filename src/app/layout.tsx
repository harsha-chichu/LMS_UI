import type { Metadata, Viewport } from "next";
import { Inter_Tight } from "next/font/google";
import { SignedOutCleanup } from "@/components/common/SignedOutCleanup";
import { ACCENT_SCRIPT } from "@/lib/accent";
import { BRAND_NAME, TAGLINE } from "@/lib/brand";
import "./globals.css";

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
});

const TITLE = `${BRAND_NAME} — ${TAGLINE}`;
const DESCRIPTION =
  "interview practice that talks back. answer out loud, get the follow-up a real interviewer would ask, and a score out of 100. bee prepared.";

export const metadata: Metadata = {
  title: { default: TITLE, template: `%s · ${BRAND_NAME}` },
  description: DESCRIPTION,
  applicationName: BRAND_NAME,
  openGraph: { type: "website", siteName: BRAND_NAME, title: TITLE, description: DESCRIPTION },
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
