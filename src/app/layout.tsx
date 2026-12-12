import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LeafBook — Digital Bill Book",
  description: "Digital 100-leaf receipt books for teams & organizations",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "LeafBook",
  },
  icons: {
    icon: "/icon-192.svg",
    apple: "/icon-192.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#2563eb",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex justify-center">
        <div className="app-shell-print w-full max-w-[460px] min-h-screen bg-[#f3f5f9] flex flex-col relative shadow-2xl">
          {children}
        </div>
      </body>
    </html>
  );
}
