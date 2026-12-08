import { Outfit } from "next/font/google";
import "../styles/themes.css";
import "../styles/base.css";
import "../styles/components.css";
import "../styles/modules.css";
import "../styles/responsive.css";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const font = Outfit({ subsets: ["latin"], weight: ["300", "400", "500", "600"] });

export const metadata = {
  title: "Daily Tracker",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: "no-referrer",
  manifest: base + "/manifest.webmanifest",
  icons: { icon: base + "/icon-192.png", apple: base + "/icon-192.png" },
  appleWebApp: { capable: true, title: "Tracker", statusBarStyle: "black-translucent" },
};
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#16120f" };

const csp = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: blob:; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://*.supabase.co wss://*.supabase.co; object-src 'none'; base-uri 'self'; form-action 'self'; manifest-src 'self'; upgrade-insecure-requests";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap" />
        {process.env.NODE_ENV === "production" && <meta httpEquiv="Content-Security-Policy" content={csp} />}
      </head>
      <body className={font.className}>{children}</body>
    </html>
  );
}