import { Instrument_Sans, Newsreader } from "next/font/google";
import "./globals.css";

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-newsreader",
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument-sans",
  display: "swap",
});

export const metadata = {
  title: "Trace4Light — Quiet analytics for Vercel projects",
  description:
    "Multi-user privacy-first analytics for developers' Vercel projects.",
  icons: {
    icon: "/brand/trace4light-tile-terracotta.svg",
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${instrumentSans.variable}`}
    >
      <body className="min-h-screen bg-cream font-sans text-ink antialiased selection:bg-terracotta/15 selection:text-ink">
        {children}
      </body>
    </html>
  );
}
