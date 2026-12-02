import type { Metadata } from "next";
import { Maven_Pro, Open_Sans } from "next/font/google";
import "./globals.css";
import { VotingProvider } from "@/components/VotingContext";
import { GoldDustBackground } from "@/components/GoldDustBackground";

const mavenPro = Maven_Pro({
  variable: "--font-maven-pro",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800", "900"],
  display: "swap",
});

const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Melhores do Ano HSC | Votação Oficial",
  description:
    "Votação oficial e 100% anônima dos Melhores do Ano HSC — Destaque do Ano, Inovação do Ano, Espírito de Equipe e DNA HSC.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${mavenPro.variable} ${openSans.variable} h-full antialiased dark`}
    >
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-[#050811] text-slate-100 selection:bg-[#D4AF37]/30 selection:text-[#F5D57A] relative"
      >
        <GoldDustBackground />
        <div className="relative z-10 flex-1 flex flex-col">
          <VotingProvider>{children}</VotingProvider>
        </div>
      </body>
    </html>
  );
}
