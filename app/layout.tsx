import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Manrope } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-manrope",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
});

export const metadata: Metadata = {
  title: "Belo Zap",
  description: "Tu nómina propia en Belo. Datos 100 % simulados.",
};

export const viewport: Viewport = {
  themeColor: "#0f0b24",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${manrope.variable} ${plexMono.variable}`}>
      <body>
        <div className="mx-auto flex min-h-dvh w-full max-w-[390px] flex-col">
          {children}
        </div>
      </body>
    </html>
  );
}
