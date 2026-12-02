"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import { Award, CheckCircle2, Home, Lock, PartyPopper } from "lucide-react";
import { HscBrand } from "@/components/HscBrand";
import { useVoting } from "@/components/VotingContext";

export default function VoteConfirmedPage() {
  const { settings } = useVoting();

  useEffect(() => {
    try {
      confetti({
        particleCount: 90,
        spread: 75,
        origin: { y: 0.6 },
        colors: ["#D4AF37", "#F5D57A", "#1D4ED8", "#FFFFFF"],
      });
    } catch {
      // ignore confetti errors in headless browsers
    }
  }, []);

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <header className="border-b border-blue-900/30 bg-[#050811]/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <HscBrand
            logoDataUrl={settings.logoDataUrl}
            companyName={settings.companyName}
            editionYear={settings.editionYear}
          />
        </div>
      </header>

      <main className="flex-1 flex items-start sm:items-center justify-center px-4 pt-8 sm:py-12 pb-12">
        <div className="max-w-xl w-full bg-transparent rounded-3xl p-4 sm:p-8 text-center space-y-6 relative">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[#D4AF37]/25 to-blue-950/60 border border-[#D4AF37]/45 flex items-center justify-center mx-auto shadow-[0_0_40px_rgba(212,175,55,0.2)]">
            <Award className="w-10 h-10 text-[#F5D57A]" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs font-heading font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Participação Confirmada com Sucesso</span>
          </div>

          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-white">
            Obrigado pelo seu voto!
          </h1>

          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            Seus votos nas 4 categorias do{" "}
            <strong className="text-white">
              Melhores do Ano {settings.companyName}
            </strong>{" "}
            foram computados com sigilo total.
          </p>

          <div className="rounded-2xl bg-[#070F22]/45 backdrop-blur-sm border border-blue-900/45 p-4 sm:p-5 space-y-2.5 text-left">
            <div className="flex items-center gap-2 text-xs font-heading font-bold uppercase tracking-wider text-[#D4AF37]">
              <PartyPopper className="w-4 h-4" />
              <span>Próximos Passos</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Os <strong>três mais votados</strong> de cada categoria serão os
              grandes finalistas, e os vencedores serão revelados durante a{" "}
              <strong className="text-[#F5D57A]">
                festa de final de ano da {settings.companyName}
              </strong>
              !
            </p>
            <div className="flex items-center gap-2 pt-1 text-xs text-slate-400">
              <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Urna criptografada: nenhum voto possui vínculo com seu nome.</span>
            </div>
          </div>

          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border border-blue-800/70 bg-blue-950/50 hover:border-[#D4AF37]/60 text-white font-heading font-semibold text-sm transition-all"
            >
              <Home className="w-4 h-4 text-[#D4AF37]" />
              <span>Voltar à Página Inicial</span>
            </Link>
          </div>
        </div>
      </main>

      <footer className="py-6 text-center text-xs text-slate-500">
        © {settings.editionYear} {settings.companyName} — Melhores do Ano
      </footer>
    </div>
  );
}

