import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import Shell from "./Shell";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Stanley Wan — Product Designer",
  description: "Making sense of complex problems with interactive, adaptable solutions.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col"><Shell>{children}</Shell></body>
    </html>
  );
}
