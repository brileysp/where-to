import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import "./globals.css";
import { loadAndApplyOverrides } from "@/lib/scoring/overridesServer";
import { OverridesApplier } from "@/components/OverridesApplier";
import { UnitsProvider } from "@/components/UnitsProvider";
import { getUnitsContext } from "@/lib/units/server";
import Script from "next/script";
import { RESUME_GUARD } from "@/lib/onboarding/resume";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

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
    <html lang="en" className={geistMono.variable}>
      <body>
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
