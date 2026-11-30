import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const yatra = localFont({
  src: "./fonts/YatraOne-Regular.woff2",
  variable: "--font-yatra",
  weight: "400",
  display: "swap",
});

const mukta = localFont({
  src: [
    { path: "./fonts/Mukta-Regular.woff2", weight: "400" },
    { path: "./fonts/Mukta-SemiBold.woff2", weight: "600" },
    { path: "./fonts/Mukta-Bold.woff2", weight: "700" },
  ],
  variable: "--font-mukta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Mithu · Your child teaches. Mithu learns.",
  description: "A 5-minute voice homework call. Mithu the parrot memorised the textbook but understands nothing, so your child has to explain it in their own words.",
};

export const viewport: Viewport = { themeColor: "#FBF3E4" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${yatra.variable} ${mukta.variable} h-full`}>
      <body className="app-bg min-h-full font-sans antialiased">{children}</body>
    </html>
  );
}
