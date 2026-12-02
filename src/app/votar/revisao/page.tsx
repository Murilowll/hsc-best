"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Lock,
  Send,
} from "lucide-react";
import { CATEGORIES, getInitials } from "@/lib/constants";
import { CategoryIcon } from "@/components/CategoryIcon";
import { VotingStepperHeader } from "@/components/VotingStepperHeader";
import { useVoting } from "@/components/VotingContext";

export default function ReviewVotesPage() {
  const router = useRouter();
  const {
    loading,
    collaborators,
    activeVoter,
    selections,
    clearSelections,
    setActiveVoter,
    refreshBootstrap,
  } = useVoting();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && !activeVoter) {
      router.replace("/");
    }
  }, [loading, activeVoter, router]);

  if (loading || !activeVoter) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-2 border-[#D4AF37] border-t-transparent animate-spin" />
      </div>
    );
  }

  const missingCategory = CATEGORIES.find((cat) => !selections[cat.slug]);

  async function handleConfirmSubmit() {
    if (missingCategory) {
      router.push(`/votar/${missingCategory.slug}`);
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/votes/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selections }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível registrar seus votos.");
        return;
      }

      clearSelections();
      setActiveVoter(null);
      await refreshBootstrap();
      router.replace("/votar/confirmado");
    } catch {
      setError("Erro de conexão ao enviar os votos. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col pb-16">
      <VotingStepperHeader currentStepSlug="revisao" />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        <div className="space-y-2 text-center sm:text-left">
          <span className="text-xs font-heading font-bold uppercase tracking-[0.18em] text-[#D4AF37]">
            Etapa Final • Conferência
          </span>
          <h1 className="font-heading text-2xl sm:text-4xl font-extrabold text-white">
            Revise suas escolhas antes de confirmar
          </h1>
          <p className="text-slate-300 text-sm sm:text-base">
            Confira abaixo seus indicados nas 4 categorias. Se quiser trocar
            algum voto, basta clicar em <strong>Alterar</strong>.
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid sm:grid-cols-2 gap-4">
          {CATEGORIES.map((cat) => {
            const candidateId = selections[cat.slug];
            const candidate =
              collaborators.find((c) => c.id === candidateId) || null;

            return (
              <div
                key={cat.slug}
                className="bg-[#070E20]/40 backdrop-blur-sm rounded-2xl p-5 flex flex-col justify-between gap-5 border border-blue-900/45 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center text-[#F5D57A] shrink-0">
                      <CategoryIcon name={cat.iconName} className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[11px] font-heading uppercase tracking-wider text-slate-400">
                        Categoria 0{cat.order}
                      </span>
                      <h2 className="font-heading text-base sm:text-lg font-bold text-white">
                        {cat.title}
                      </h2>
                    </div>
                  </div>

                  <Link
                    href={`/votar/${cat.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-heading font-semibold text-[#F5D57A] hover:underline shrink-0"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Alterar</span>
                  </Link>
                </div>

                {candidate ? (
                  <div className="flex items-center gap-3.5 rounded-xl bg-[#070E20] border border-[#D4AF37]/35 p-3.5">
                    <div className="w-10 h-10 rounded-full bg-[#D4AF37] text-[#050811] font-heading font-bold text-sm flex items-center justify-center shrink-0">
                      {getInitials(candidate.name)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs text-slate-400">Seu voto:</div>
                      <div className="font-heading font-bold text-white truncate">
                        {candidate.name}
                      </div>
                    </div>
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 ml-auto shrink-0" />
                  </div>
                ) : (
                  <Link
                    href={`/votar/${cat.slug}`}
                    className="rounded-xl bg-amber-950/30 border border-amber-500/40 p-3.5 text-xs text-amber-200 text-center font-semibold hover:bg-amber-950/50"
                  >
                    Nenhum candidato selecionado — Clique para escolher
                  </Link>
                )}
              </div>
            );
          })}
        </div>

        {/* Anonymity Notice */}
        <div className="bg-[#070E20]/40 backdrop-blur-sm rounded-2xl p-5 border border-blue-900/45 flex items-start gap-3.5">
          <Lock className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            <strong className="text-white font-heading">
              Confirmação Definitiva e Anônima:
            </strong>{" "}
            Ao clicar em confirmar, o sistema marcará apenas que{" "}
            <strong className="text-[#F5D57A]">{activeVoter.name}</strong> já
            participou e depositará 4 cédulas totalmente desvinculadas na urna
            digital. Após o envio, não será possível alterar os votos.
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-xl bg-red-950/60 border border-red-500/40 p-4 text-sm text-red-200">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
          <Link
            href={`/votar/${CATEGORIES[CATEGORIES.length - 1].slug}`}
            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl border border-blue-900/70 bg-[#091226] hover:bg-blue-950/70 text-slate-200 font-heading font-semibold text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para DNA HSC</span>
          </Link>

          <button
            type="button"
            disabled={submitting || Boolean(missingCategory)}
            onClick={handleConfirmSubmit}
            className="gold-button inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl font-heading font-extrabold text-base cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>
              {submitting
                ? "Depositando votos na urna..."
                : "Confirmar e Enviar Votos Anônimos"}
            </span>
          </button>
        </div>
      </main>
    </div>
  );
}

