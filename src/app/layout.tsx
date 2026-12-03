import type { Metadata, Viewport } from "next";
import { Inter, Poppins } from "next/font/google";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import RegisterServiceWorker from "@/components/RegisterServiceWorker";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const poppins = Poppins({ variable: "--font-poppins", subsets: ["latin"], weight: ["600", "700"] });

export const metadata: Metadata = {
  title: "Bellara",
  description: "Upload your school WhatsApp group and see only what you need to know or do.",
  appleWebApp: { title: "Bellara" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1f5fd1",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${poppins.variable} h-full antialiased`}>
      <body className="min-h-full font-sans text-body">
        {children}
        <RegisterServiceWorker />
        {/* Vercel Web Analytics: counts visitors and page views, no cookies. Turned on in the Vercel dashboard. */}
        <Analytics />
      </body>
    </html>
  );
}
