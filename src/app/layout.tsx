import type { Metadata, Viewport } from "next";
import { Instrument_Sans, JetBrains_Mono } from "next/font/google";
import { I18nProvider } from "@/i18n";
import { SITE_URL } from "@/lib/site";
import { PageviewTracker } from "./_components/PageviewTracker";
import "./globals.css";

// next/font self-hosts these at build time: no request to Google from the user's browser.
const sans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-instrument",
  display: "swap",
});
const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains",
  display: "swap",
});

const title = "TradeKundli: Apne trades ki kundli dekho | F&O trade analysis";
const description =
  "Zerodha F&O tradebook upload karo, pata chalega paisa kahan leak ho raha hai. Free, bina login, data browser se bahar nahi jaata. " +
  "Find where your F&O money leaks: revenge trades, bad hours, overtrading, charges. Free, private, in your browser.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: "%s | TradeKundli" },
  description,
  applicationName: "TradeKundli",
  keywords: [
    "Zerodha tradebook analysis",
    "F&O trading journal",
    "options trading mistakes",
    "trade kundli",
    "revenge trading",
    "Zerodha charges calculator",
  ],
  openGraph: {
    type: "website",
    siteName: "TradeKundli",
    title,
    description,
    url: "/",
    locale: "en_IN",
  },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = { themeColor: "#f6f6f4", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN" className={`${sans.variable} ${mono.variable}`}>
      <body className="min-h-screen bg-paper font-sans text-ink antialiased">
        <I18nProvider>{children}</I18nProvider>
        <PageviewTracker />
      </body>
    </html>
  );
}
