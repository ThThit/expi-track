import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { themeScript } from "@/app/_lib/theme";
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
  title: "Expi Track: expenses from your bank slips",
  description:
    "Upload a Thai bank payment slip or a Shopee order screenshot. Claude reads it, you check the details, and the app saves the expense. See monthly totals on any device.",
};

export const viewport: Viewport = {
  // No themeColor here: the theme script in <head> sets the status bar to match the chosen mode.
  colorScheme: "light dark",
  // Paint edge to edge on iPhone; content pads itself clear with env(safe-area-inset-*).
  viewportFit: "cover",
  // The keyboard shrinks the layout instead of covering inputs (Android Chrome).
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The theme script sets data-theme on <html> before React loads, so React must not warn.
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
        {/* Vercel Web Analytics: anonymous page views, no cookies. Off until enabled in Vercel. */}
        <Analytics />
      </body>
    </html>
  );
}
