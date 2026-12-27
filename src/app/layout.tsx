import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Noto_Sans_Thai } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Geist has no Thai glyphs, so Thai notes such as ข้าวมันไก่ fall back to this face.
const notoSansThai = Noto_Sans_Thai({
  variable: "--font-thai",
  subsets: ["thai"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Expi Track: expenses from your bank slips",
  description:
    "Send a Thai bank payment slip to Claude. It reads the slip, checks the details with you, and saves the expense. See monthly totals on any device.",
};

export const viewport: Viewport = {
  // The page is light only, and the status bar should match the white header.
  themeColor: "#ffffff",
  colorScheme: "light",
  // Paint edge to edge on iPhone; content pads itself clear with env(safe-area-inset-*).
  viewportFit: "cover",
  // The keyboard shrinks the layout instead of covering inputs (Android Chrome).
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${notoSansThai.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
