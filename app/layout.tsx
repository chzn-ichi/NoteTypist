import type { Metadata } from "next";
import Script from "next/script";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono" });
const grotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-space-grotesk",
});

export const metadata: Metadata = {
  title: {
    default: "NoteTypist: Type to Learn. Learn to Type.",
    template: "%s | NoteTypist",
  },
  description:
    "Type to Learn. Learn to Type. Turn your study notes into typing practice.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${mono.variable} ${grotesk.variable}`}
    >
      <body className="min-h-screen bg-paper font-sans text-ink antialiased">
        {/* Applies the saved theme before the page paints, so there is no flash of the wrong colors */}
        <Script id="theme-init" strategy="beforeInteractive">
          {`try{var t=localStorage.getItem("notetypist-theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`}
        </Script>
        {children}
      </body>
    </html>
  );
}