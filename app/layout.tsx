import type { Metadata, Viewport } from "next";
import { Courier_Prime, Instrument_Serif } from "next/font/google";
import "./globals.css";

const display = Instrument_Serif({ variable: "--font-instrument-serif", subsets: ["latin"], weight: "400" });
const mono = Courier_Prime({ variable: "--font-courier-prime", subsets: ["latin"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: "the fitting room",
  description: "Find your kind of store in Canggu, Pererenan and Seseh, and see yourself in its clothes.",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  appleWebApp: { capable: true, title: "fitting room", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#f1e5db",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${mono.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
