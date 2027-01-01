import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import Providers from "./providers";
import Navbar from "@/components/navbar/navbar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  preload: false,
});

const FONTS = {
  inter: "--font-inter",
};

// ← Change this to try another font
const ACTIVE_FONT: keyof typeof FONTS = "inter";

const fontVariables = [geistSans, geistMono, inter]
  .map((font) => font.variable)
  .join(" ");

export const metadata: Metadata = {
  title: {
    default: "EU Football Stats",
    template: "%s | EU Football Stats",
  },
  description: "Made by Sean Previty",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${fontVariables} font-sans antialiased dark:bg-gray-900`}
        style={
          {
            "--font-active": `var(${FONTS[ACTIVE_FONT]})`,
          } as React.CSSProperties
        }
      >
        <Providers>
          <Navbar />
          {children}
        </Providers>
        {/* Shows the messages from withToast. Dark, like the rest of the site. */}
        <Toaster theme="dark" richColors closeButton />
      </body>
    </html>
  );
}
