import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AudioWaveform } from "lucide-react";
import { Navigation } from "@/components/navigation";
import { Providers } from "@/components/providers";
<<<<<<< HEAD
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Dashboard | Melodify Research Lab", template: "%s | Melodify Research Lab" },
=======
import { HealthIndicator, ModelIndicator } from "@/components/health";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Dashboard | MusicAI Research Lab", template: "%s | MusicAI Research Lab" },
>>>>>>> origin/dev
  description: "Local workstation for music research.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <a href="#main" className="skip">Skip to content</a>
          <header className="topbar">
              <div className="brand"><span className="brand-icon"><AudioWaveform size={23} aria-hidden="true" /></span>
<<<<<<< HEAD
                <span>Melodify</span>
              </div>
              <Navigation />
                <div className="topbar-controls">
                  <label className="theme-switch">
                    <input type="checkbox" id="dark-theme" role="switch" />
                    <span className="theme-switch-track" aria-hidden="true" />
                    Dark theme
                  </label>
=======
                <span>MusicAI</span>
              </div>
              <Navigation />
                <div className="topbar-controls">
                  <label><input type="checkbox" id="dark-theme" /> Dark theme</label>
                  <HealthIndicator />
                  <ModelIndicator />
>>>>>>> origin/dev
                </div>
          </header>
          <main id="main" tabIndex={-1}>{children}</main>
        </Providers>
      </body>
    </html>
  );
}
