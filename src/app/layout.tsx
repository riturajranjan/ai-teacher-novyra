import type { Metadata, Viewport } from "next";
import "./globals.css";

import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import GridHome from "@/components/common/GridHome";
import ServiceWorkerRegistration from "@/components/pwa/ServiceWorkerRegistration";
import InstallPrompt from "@/components/pwa/InstallPrompt";

export const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "Novyra Academy — AI-Powered Learning",
  description: "AI-powered curriculum, AI Teacher, and adaptive learning for CBSE students.",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b1326",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable} h-full antialiased`}>
      <body className="overflow-x-hidden selection:bg-primary/30 bg-background">
        <GridHome />

        {children}

        <ServiceWorkerRegistration />
        <InstallPrompt />
      </body>
    </html>
  );
}
