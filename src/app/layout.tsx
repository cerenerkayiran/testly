import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

// latin-ext is needed for Turkish letters like ğ, ş and ı
const geist = Geist({
  subsets: ["latin", "latin-ext"],
  variable: '--font-geist-sans',
});

export const metadata: Metadata = {
  title: "Exam Question Generator",
  description: "Generate exam questions using AI in English or Turkish",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geist.variable} font-sans`}>{children}</body>
    </html>
  );
}
