"use client";

import React, { Suspense, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { CATEGORIES, getInitials } from "@/lib/constants";
import { CollaboratorSearchSelect } from "@/components/CollaboratorSearchSelect";
import { VotingStepperHeader } from "@/components/VotingStepperHeader";
import { useVoting } from "@/components/VotingContext";

function CategoryVoteContent() {
  const params = useParams<{ categoria: string }>();
  const router = useRouter();
  const {
    loading,
    collaborators,
    activeVoter,
    selections,
    setSelection,
    clearSelections,
  } = useVoting();

  const categoryIndex = useMemo(
    () => CATEGORIES.findIndex((c) => c.slug === params.categoria),
    [params.categoria]
  );

  const category = categoryIndex >= 0 ? CATEGORIES[categoryIndex] : null;
  const prevCategory =
    categoryIndex > 0 ? CATEGORIES[categoryIndex - 1] : null;
  const nextCategory =
    categoryIndex >= 0 && categoryIndex < CATEGORIES.length - 1
      ? CATEGORIES[categoryIndex + 1]
      : null;

  useEffect(() => {
    if (!loading && !activeVoter) {
      router.replace("/");
    } else if (!loading && !category) {
      router.replace(`/votar/${CATEGORIES[0].slug}`);
    }
  }, [loading, activeVoter, category, router]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get("fresh") === "1") {
        clearSelections();
        router.replace(`/votar/${params.categoria}`);
      }
    }
  }, [params.categoria, clearSelections, router]);

  const eligibleCandidates = useMemo(() => {
    if (!activeVoter) return [];
    return collaborators.filter(
      (c) => !c.isDirectorOrPartner && c.id !== activeVoter.id
    );
  }, [collaborators, activeVoter]);

  if (loading || !activeVoter || !category) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-2 border-[#D4AF37] border-t-transparent animate-spin" />
      </div>
    );
  }

  const selectedCandidateId = selections[category.slug] || "";
  const selectedCandidate = selectedCandidateId
    ? eligibleCandidates.find((c) => c.id === selectedCandidateId) || null
    : null;

  function handleContinue() {
    if (!selectedCandidateId || !category) return;
    if (nextCategory) {
      router.push(`/votar/${nextCategory.slug}`);
    } else {
      router.push("/votar/revisao");
    }
  }

  function handleBack() {
    if (prevCategory) {
      router.push(`/votar/${prevCategory.slug}`);
    } else {
      router.push("/");
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <VotingStepperHeader currentStepSlug={category.slug} />

      <main className="flex-1 flex items-start justify-center px-4 sm:px-6 pt-6 sm:pt-10 pb-12">
        <div className="max-w-xl w-full bg-transparent rounded-3xl p-2 sm:p-4 space-y-6 relative">
          {/* Category Info */}
          <div className="space-y-3">
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-white">
              {category.title}
            </h1>

            <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
              {category.description}
            </p>

            <p className="text-xs sm:text-sm text-[#F5D57A]/90 flex items-start gap-2 pt-0.5">
              <Sparkles className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
              <span>{category.promptHint}</span>
            </p>
          </div>

          {/* Candidate Search Select (starts empty with zero pre-selected name) */}
          <div className="space-y-3">
            <label className="block text-xs font-heading font-semibold uppercase tracking-wider text-slate-300">
              Escolha seu indicado(a)
            </label>

            <CollaboratorSearchSelect
              key={category.slug}
              mode="candidate"
              collaborators={eligibleCandidates}
              value={selectedCandidateId}
              onChange={(candId) => {
                if (!candId) {
                  setSelection(category.slug, "");
                } else {
                  setSelection(category.slug, candId);
                }
              }}
              placeholder="Pesquise e selecione um colaborador..."
            />

            {selectedCandidate ? (
              <div className="flex items-center gap-3 rounded-2xl bg-[#D4AF37]/12 border border-[#D4AF37]/45 px-4 py-3">
                <div className="w-9 h-9 rounded-full bg-[#D4AF37] text-[#050811] font-heading font-bold text-xs flex items-center justify-center shrink-0">
                  {getInitials(selectedCandidate.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] text-[#F5D57A]/85">
                    Indicado(a) em {category.title}:
                  </div>
                  <div className="font-heading font-bold text-white text-sm sm:text-base truncate">
                    {selectedCandidate.name}
                  </div>
                </div>
                <CheckCircle2 className="w-5 h-5 text-[#D4AF37] shrink-0" />
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-slate-400 px-1">
                <ShieldAlert className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                <span>
                  Nenhum nome selecionado • Seu próprio nome não aparece na
                  lista.
                </span>
              </div>
            )}
          </div>

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-blue-950/70">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-2 px-4 py-3.5 rounded-xl border border-blue-900/70 bg-[#0A1328] hover:bg-blue-950/70 text-slate-200 text-sm font-heading font-semibold transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{prevCategory ? "Anterior" : "Início"}</span>
            </button>

            <button
              type="button"
              disabled={!selectedCandidateId}
              onClick={handleContinue}
              className="gold-button flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-heading font-bold text-sm sm:text-base cursor-pointer"
            >
              <span>
                {nextCategory ? "Próxima Categoria" : "Revisar Meus Votos"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function CategoryVotePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-10 h-10 rounded-full border-2 border-[#D4AF37] border-t-transparent animate-spin" />
        </div>
      }
    >
      <CategoryVoteContent />
    </Suspense>
  );
}
