import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "SmartDocs Invoice Dashboard", description: "AI-powered invoice processing dashboard" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
