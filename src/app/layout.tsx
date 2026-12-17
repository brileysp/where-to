import type { Metadata } from "next";
import { Geist_Mono, IBM_Plex_Mono, Libre_Franklin, Oswald, Yellowtail } from "next/font/google";
import "./globals.css";
import "./departures.css";
import "./departures-screens.css";
import { loadAndApplyOverrides } from "@/lib/scoring/overridesServer";
import { OverridesApplier } from "@/components/OverridesApplier";
import { UnitsProvider } from "@/components/UnitsProvider";
import { getUnitsContext } from "@/lib/units/server";
import Script from "next/script";
import { RESUME_GUARD } from "@/lib/onboarding/resume";
import { SKIN_SCRIPT } from "@/lib/skin-script";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Fonts for the trial Departures look only (see departures.css). Not preloaded, so the normal look never downloads them.
const dpDisplay = Oswald({ variable: "--dp-font-display", subsets: ["latin"], weight: ["500", "600"], preload: false });
const dpBody = Libre_Franklin({ variable: "--dp-font-body", subsets: ["latin"], weight: ["400", "500", "600", "700"], preload: false });
const dpMono = IBM_Plex_Mono({ variable: "--dp-font-mono", subsets: ["latin"], weight: ["400", "500", "600"], preload: false });
const dpScript = Yellowtail({ variable: "--dp-font-script", subsets: ["latin"], weight: "400", preload: false });

export const metadata: Metadata = {
  title: "Where To?",
  description: "Find the best places for your trip, matched to what you love and when you can go.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Admin edits to the interest list and personas, applied here on the server and again in the browser before any page renders.
  const overrides = await loadAndApplyOverrides();
  // Home country, which decides the units (°F or °C, miles or km, feet or metres) text is shown in.
  const unitsContext = await getUnitsContext();
  return (
    <html lang="en" className={`${geistMono.variable} ${dpDisplay.variable} ${dpBody.variable} ${dpMono.variable} ${dpScript.variable}`} suppressHydrationWarning>
      <body>
        {/* Look switch: Departures is the default; ?skin=classic brings back the classic look in this browser, ?skin=departures returns. */}
        <Script id="skin-switch" strategy="beforeInteractive">{SKIN_SCRIPT}</Script>
        {/* Onboarding only: keeps the screen hidden while a refreshed tab's progress is put back (see RESUME_GUARD). */}
        <Script id="ob2-resume-guard" strategy="beforeInteractive">{RESUME_GUARD}</Script>
        <OverridesApplier overrides={overrides} />
        <UnitsProvider country={unitsContext.country} source={unitsContext.source} units={unitsContext.units}>
          {children}
        </UnitsProvider>
      </body>
    </html>
  );
}
