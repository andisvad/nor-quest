import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nor Quest — Academia curiozității",
  description: "Misiuni scurte care descoperă și dezvoltă profilul academic, logic și creativ al lui Nor.",
  openGraph: {
    title: "Nor Quest — Academia curiozității",
    description: "Descoperă lumea prin misiuni de logică, știință și creativitate.",
    images: [{ url: "https://nor-quest-academia.luana-stefan.chatgpt.site/og.png", alt: "Nor Quest — Academia curiozității" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Nor Quest — Academia curiozității",
    images: ["https://nor-quest-academia.luana-stefan.chatgpt.site/og.png"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ro"><body>{children}</body></html>;
}
