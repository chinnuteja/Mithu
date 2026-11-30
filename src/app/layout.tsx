import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// All fonts are self-hosted (SIL Open Font License 1.1); licences sit next to the files.
const kalam = localFont({
  src: [
    { path: "./fonts/Kalam-Latin-400.woff2", weight: "400" },
    { path: "./fonts/Kalam-Latin-700.woff2", weight: "700" },
  ],
  variable: "--font-kalam",
  display: "swap",
});

// Devanagari glyphs (रट्टा!, शाबाश!) come from this second face via the font stack.
const kalamDeva = localFont({
  src: [
    { path: "./fonts/Kalam-Deva-400.woff2", weight: "400" },
    { path: "./fonts/Kalam-Deva-700.woff2", weight: "700" },
  ],
  variable: "--font-kalam-deva",
  display: "swap",
  preload: false,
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

const courier = localFont({
  src: "./fonts/CourierPrime-400.woff2",
  variable: "--font-courier",
  weight: "400",
  display: "swap",
  preload: false,
});

const kannada = localFont({
  src: "./fonts/NotoSansKannada.woff2",
  variable: "--font-kannada",
  weight: "100 900",
  display: "swap",
  preload: false,
});

export function generateMetadata(): Metadata {
  const title = "Mithu: the parrot your child teaches";
  const description = "A five-minute homework call in Hinglish. Teach Mithu the water cycle in your own words and watch your explanation become a notebook drawing.";
  const railwayDomain = process.env.RAILWAY_PUBLIC_DOMAIN?.trim();
  return {
    metadataBase: new URL(railwayDomain ? `https://${railwayDomain}` : process.env.RENDER_EXTERNAL_URL || "http://localhost:3000"),
    title,
    description,
    openGraph: {
      type: "website", title, description, siteName: "Mithu",
      images: [{ url: "/mithu-notebook.jpg", width: 1200, height: 630, alt: "Mithu beside a hand-drawn water cycle labelled in the child’s own words" }],
    },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = { themeColor: "#C8935A" };

// Runs before first paint: scale the 1440×800 desk to the window, and pick desk vs. single-page layout.
const STAGE_SCRIPT = `(function(){var d=document.documentElement;function f(){var w=innerWidth,h=innerHeight;d.style.setProperty('--s',String(Math.min(w/1440,h/800)));d.dataset.layout=w<768?'mobile':'desk';}f();addEventListener('resize',f);})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${kalam.variable} ${kalamDeva.variable} ${mukta.variable} ${courier.variable} ${kannada.variable} h-full`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: STAGE_SCRIPT }} />
      </head>
      <body className="desk min-h-full font-ui antialiased">{children}</body>
    </html>
  );
}
