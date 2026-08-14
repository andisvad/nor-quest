import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nor Quest — Academia curiozității",
  description: "Misiuni scurte care descoperă și dezvoltă profilul academic, logic și creativ al lui Nor.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ro"><body>{children}</body></html>;
}
