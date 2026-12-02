import type { Metadata, Viewport } from "next";
import { Big_Shoulders, Manrope } from "next/font/google";
import "./globals.css";
import QueryProvider from "@/providers/QueryProvider";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import IntroSplash from "@/components/shared/IntroSplash";
import SpatialNavProvider from "@/providers/SpatialNavProvider";

const body = Manrope({ variable: "--font-body", subsets: ["latin"] });
const display = Big_Shoulders({
  variable: "--font-display-face",
  subsets: ["latin"],
  weight: ["600", "800", "900"],
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: { default: "Movie House", template: "%s · Movie House" },
  description: "Every movie and series on your ISP's FTP server, in one place.",
};

export const viewport: Viewport = { themeColor: "#07070a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable} antialiased`}>
      <body className="grain flex min-h-dvh flex-col">
        <QueryProvider>
          <SpatialNavProvider>
            <IntroSplash />
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
          </SpatialNavProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
