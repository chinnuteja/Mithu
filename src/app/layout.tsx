import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Nunito (SIL OFL 1.1), self-hosted so the build never needs the network for fonts.
const nunito = localFont({
  src: "./fonts/nunito-latin-wght.woff2",
  variable: "--font-nunito",
  weight: "200 1000",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Mithu · Your child teaches. Mithu learns.",
  description:
    "A 5-minute voice homework call. Mithu the parrot memorised the textbook but understands nothing, so your child has to explain it in their own words.",
};

export const viewport: Viewport = {
  themeColor: "#fff8ec",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${nunito.variable} h-full`}>
      <body className="app-bg min-h-full font-sans antialiased">{children}</body>
    </html>
  );
}
