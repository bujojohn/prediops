import type { Metadata } from "next";
import { connection } from "next/server";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { QueryProvider } from "@/lib/providers/query-provider";
import { DisplaySettingsProvider } from "./contexts/DisplaySettingsContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { SidebarWrapper } from "./components/navigation/SidebarWrapper";
import { Footer } from "./components/layout/Footer";
import { DemoBanner } from "./components/layout/DemoBanner";
import { DemoLeaguesProvider } from "./contexts/DemoModeContext";
import { getDemoTopLeagues } from "@/lib/demo/demo-data";
import { isDemoMode } from "@/lib/demo/demo-mode";
// import { DatePickerProvider } from "./components/date-picker";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const baseMetadata: Metadata = {
  title: "Prediops - Sports Predictions & Analytics",
  description: "AI-powered sports predictions and value betting opportunities across 111+ leagues worldwide",
  icons: {
    icon: [
      { url: '/logo/favicon.ico', sizes: '32x32' },
      { url: '/logo/logo.svg', type: 'image/svg+xml' }
    ],
    apple: { url: '/logo/logo.svg', sizes: '180x180' },
  },
  manifest: '/logo/manifest.json',
};

export async function generateMetadata(): Promise<Metadata> {
  // Made-up matches don't belong in search results. The home page and the
  // legal pages have no match data and set their own robots value.
  return (await isDemoMode())
    ? { ...baseMetadata, robots: { index: false, follow: true } }
    : baseMetadata;
}


export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Checked for each request, so a page built earlier can't leave the notice out
  await connection();
  const demoMode = await isDemoMode();

  return (
    <html lang="en">
      <head>
        {process.env.NODE_ENV === 'production' && (
          <>
            {/* Google Analytics */}
            <Script
              src="https://www.googletagmanager.com/gtag/js?id=G-H36GDSZF8G"
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);} 
                gtag('js', new Date());
                gtag('config', 'G-H36GDSZF8G');
              `}
            </Script>
          </>
        )}
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-gray-50 dark:bg-gray-900`}
      >
        <QueryProvider>
          <ThemeProvider>
            <DisplaySettingsProvider>
              <DemoLeaguesProvider value={demoMode ? getDemoTopLeagues() : null}>
                <SidebarWrapper banner={demoMode ? <DemoBanner /> : null}>
                  {children}
                  <Footer />
                </SidebarWrapper>
              </DemoLeaguesProvider>
            </DisplaySettingsProvider>
          </ThemeProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
