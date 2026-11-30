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

export const metadata: Metadata = {
  title: "Mithu · Your child teaches. Mithu learns.",
  description:
    "A 5-minute voice homework call. Mithu the parrot memorised the textbook but understands nothing, so your child has to explain it in their own words.",
};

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
