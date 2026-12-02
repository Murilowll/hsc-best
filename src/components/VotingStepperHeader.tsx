"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Lock, LogOut } from "lucide-react";
import { CATEGORIES } from "@/lib/constants";
import { HscBrand } from "./HscBrand";
import { useVoting } from "./VotingContext";

interface VotingStepperHeaderProps {
  currentStepSlug: string; // category slug or "revisao"
}

export function VotingStepperHeader({
  currentStepSlug,
}: VotingStepperHeaderProps) {
  const router = useRouter();
  const { settings, activeVoter, selections, setActiveVoter } = useVoting();

  async function handleExit() {
    await fetch("/api/voter/logout", { method: "POST" });
    setActiveVoter(null);
    router.push("/");
  }

  const allFourSelected = CATEGORIES.every((c) => Boolean(selections[c.slug]));

  return (
    <header className="sticky top-0 z-30 border-b border-blue-900/40 bg-[#050811]/90 backdrop-blur-xl">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="hover:opacity-90 transition-opacity">
            <HscBrand
              compact
              logoDataUrl={settings.logoDataUrl}
              companyName={settings.companyName}
              editionYear={settings.editionYear}
            />
          </Link>

          {activeVoter && (
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-300 bg-blue-950/60 border border-blue-800/40 px-3 py-1.5 rounded-full">
                <Lock className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span className="text-slate-400">Voto anônimo:</span>
                <strong className="font-heading text-white">
                  {activeVoter.name}
                </strong>
              </div>
              <button
                type="button"
                onClick={handleExit}
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-white/5 transition-colors"
                title="Sair e trocar colaborador"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sair</span>
              </button>
            </div>
          )}
        </div>

        {/* Stepper Navigation across separate pages */}
        <nav
          aria-label="Etapas da votação"
          className="grid grid-cols-5 gap-1.5 sm:gap-2"
        >
          {CATEGORIES.map((cat) => {
            const isCurrent = currentStepSlug === cat.slug;
            const isCompleted = Boolean(selections[cat.slug]);

            return (
              <Link
                key={cat.slug}
                href={`/votar/${cat.slug}`}
                className={`group flex items-center justify-center sm:justify-start gap-2 px-2.5 py-2 rounded-xl border text-xs font-heading transition-all ${
                  isCurrent
                    ? "bg-[#D4AF37]/15 border-[#D4AF37] text-[#F5D57A] shadow-[0_0_15px_rgba(212,175,55,0.18)]"
                    : isCompleted
                      ? "bg-blue-950/50 border-blue-700/50 text-slate-200 hover:border-[#D4AF37]/50"
                      : "bg-[#091124]/80 border-blue-950/60 text-slate-400 hover:text-slate-200"
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                    isCurrent
                      ? "bg-[#D4AF37] text-[#050811]"
                      : isCompleted
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                        : "bg-blue-950 text-slate-400"
                  }`}
                >
                  {isCompleted && !isCurrent ? (
                    <Check className="w-3 h-3" />
                  ) : (
                    cat.order
                  )}
                </span>
                <span className="hidden md:inline font-semibold truncate">
                  {cat.shortTitle}
                </span>
              </Link>
            );
          })}

          <Link
            href={allFourSelected ? "/votar/revisao" : "#"}
            onClick={(e) => {
              if (!allFourSelected) e.preventDefault();
            }}
            className={`flex items-center justify-center sm:justify-start gap-2 px-2.5 py-2 rounded-xl border text-xs font-heading transition-all ${
              currentStepSlug === "revisao"
                ? "bg-[#D4AF37]/15 border-[#D4AF37] text-[#F5D57A] shadow-[0_0_15px_rgba(212,175,55,0.18)]"
                : allFourSelected
                  ? "bg-blue-950/50 border-[#D4AF37]/40 text-[#F5D57A] hover:border-[#D4AF37]"
                  : "bg-[#070D1C]/60 border-blue-950/40 text-slate-600 cursor-not-allowed"
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                currentStepSlug === "revisao"
                  ? "bg-[#D4AF37] text-[#050811]"
                  : allFourSelected
                    ? "bg-[#D4AF37]/25 text-[#F5D57A]"
                    : "bg-slate-900 text-slate-600"
              }`}
            >
              ✓
            </span>
            <span className="hidden md:inline font-semibold truncate">
              Revisão
            </span>
          </Link>
        </nav>
      </div>
    </header>
  );
}

