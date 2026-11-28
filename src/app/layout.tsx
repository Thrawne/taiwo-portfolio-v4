import type { Metadata } from "next";
import { Inter, Instrument_Serif, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ContentProvider } from "@/cms/store";
import { Toolbar } from "@/cms/Toolbar";
import { ThemeSwitch, themeScript } from "@/components/ThemeSwitch";
import { canEdit, readContent } from "@/lib/content";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-serif", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export function generateMetadata(): Metadata {
  const { site } = readContent();
  return {
    title: { default: `${site.name}, ${site.role.toLowerCase()}`, template: `%s · ${site.name}` },
    description: "I design and build products for startups, from the first screens to the design system they ship on.",
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const content = readContent();
  return (
    <html lang="en" className={`${inter.variable} ${serif.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ContentProvider initial={content} canEdit={canEdit}>
          <Header />
          <main>{children}</main>
          <Footer />
          {canEdit && <Toolbar />}
          <ThemeSwitch />
        </ContentProvider>
      </body>
    </html>
  );
}
