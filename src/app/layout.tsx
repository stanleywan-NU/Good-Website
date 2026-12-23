import type { Metadata } from "next";
import { Geist, Shantell_Sans } from "next/font/google";
import "./globals.css";
import Shell from "./Shell";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

// The hand lettering: headlines, the menu, titles, labels and buttons.
const shantell = Shantell_Sans({
  variable: "--font-shantell",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Stanley Wan — Product Designer",
  description: "Making sense of complex problems with interactive, adaptable solutions.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} ${shantell.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col"><Shell>{children}</Shell></body>
    </html>
  );
}
