import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "Orkes Human Task Demo",
  description:
    "Generic Human Task inbox and form renderer for Orkes Conductor — shows the API calls for every interaction.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">
        <Providers>
          {/* Global nav */}
          <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur sticky top-0 z-40">
            <div className="max-w-5xl mx-auto px-6 h-14 flex items-center gap-3">
              <div className="flex items-center gap-2">
                {/* Orkes-style logo mark */}
                <div className="w-6 h-6 rounded-md bg-indigo-500 flex items-center justify-center text-white font-bold text-xs">
                  O
                </div>
                <span className="font-semibold text-slate-100 text-sm">
                  Human Task Demo
                </span>
              </div>
              <span className="text-slate-700 text-sm">|</span>
              <span className="text-xs text-slate-500">
                Orkes Conductor · ADMIN inbox · generic form renderer
              </span>
              <div className="ml-auto">
                <Link
                  href="/settings"
                  className="text-xs text-slate-500 hover:text-slate-300 transition border border-slate-800 hover:border-slate-600 rounded-lg px-3 py-1.5"
                >
                  ⚙ Settings
                </Link>
              </div>
            </div>
          </header>

          {/* Page content */}
          <main className="pb-16">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
