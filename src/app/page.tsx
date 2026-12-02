"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Lock, Mail } from "lucide-react";
import { CATEGORIES } from "@/lib/constants";
import { HscBrand } from "@/components/HscBrand";
import { CollaboratorSearchSelect } from "@/components/CollaboratorSearchSelect";
import { useVoting } from "@/components/VotingContext";

export default function HomePage() {
  const router = useRouter();
  const {
    loading,
    settings,
    collaborators,
    setActiveVoter,
    clearSelections,
  } = useVoting();

  const [selectedVoterId, setSelectedVoterId] = useState("");
  const [emailValue, setEmailValue] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleStartVoting(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!selectedVoterId) {
      setError("Selecione o seu nome na lista de colaboradores.");
      return;
    }
    if (!emailValue.trim()) {
      setError("Informe o seu e-mail corporativo para validação.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/voter/identify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          voterId: selectedVoterId,
          credentialType: "email",
          credentialValue: emailValue,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível validar sua entrada.");
        return;
      }

      // Garante que nenhuma categoria venha com nome pré-selecionado
      clearSelections();
      setActiveVoter(data.voter);
      router.push(`/votar/${CATEGORIES[0].slug}`);
    } catch {
      setError("Falha de conexão. Tente novamente em instantes.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-start px-4 pt-8 sm:pt-12 pb-12">
      <div className="w-full max-w-md space-y-7">
        {/* Brand Top */}
        <div className="flex justify-center">
          <HscBrand
            logoDataUrl={settings.logoDataUrl}
            companyName={settings.companyName}
            editionYear={settings.editionYear}
          />
        </div>

        {/* Centered Identification Form (Transparent over Gold Dust) */}
        <div className="bg-transparent rounded-3xl p-2 sm:p-4 space-y-6 relative">

          {!settings.votingOpen ? (
            <div className="py-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6 text-[#D4AF37]" />
              </div>
              <h1 className="font-heading text-xl font-bold text-white">
                Votação Encerrada
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                O período de votação foi encerrado. Os vencedores serão
                revelados durante a festa de final de ano da{" "}
                {settings.companyName}!
              </p>
            </div>
          ) : (
            <form onSubmit={handleStartVoting} className="space-y-5">
              <div className="space-y-1.5">
                <span className="text-xs font-heading font-bold uppercase tracking-wider text-[#D4AF37]">
                  Identificação Obrigatória
                </span>
                <h1 className="font-heading text-2xl font-bold text-white">
                  Comece sua votação
                </h1>
                <p className="text-sm text-slate-400">
                  Identifique-se para liberarmos sua cédula anônima.
                </p>
              </div>

              {/* 1. Nome */}
              <div className="space-y-2">
                <label className="block text-xs font-heading font-semibold uppercase tracking-wider text-slate-300">
                  1. Seu Nome
                </label>
                {loading ? (
                  <div className="h-12 rounded-xl bg-blue-950/40 animate-pulse border border-blue-900/40" />
                ) : (
                  <CollaboratorSearchSelect
                    mode="voter"
                    collaborators={collaborators}
                    value={selectedVoterId}
                    onChange={(id) => {
                      setSelectedVoterId(id);
                      setError("");
                    }}
                    placeholder="Pesquise e selecione o seu nome..."
                  />
                )}
              </div>

              {/* 2. E-mail Corporativo (apenas e-mail) */}
              <div className="space-y-2">
                <label className="block text-xs font-heading font-semibold uppercase tracking-wider text-slate-300">
                  2. E-mail Corporativo
                </label>
                <div className="relative flex items-center">
                  <Mail className="w-4 h-4 text-[#D4AF37] absolute left-4 pointer-events-none" />
                  <input
                    type="email"
                    autoComplete="email"
                    value={emailValue}
                    onChange={(e) => {
                      setEmailValue(e.target.value);
                      setError("");
                    }}
                    placeholder={
                      settings.allowedEmailDomain
                        ? `seunome@${settings.allowedEmailDomain}`
                        : "seunome@hsc.com.br"
                    }
                    className="w-full rounded-xl bg-[#091226]/55 backdrop-blur-sm border border-blue-900/60 focus:border-[#D4AF37] focus:outline-none pl-11 pr-4 py-3.5 text-white placeholder-slate-500 text-sm sm:text-base transition-colors"
                  />
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2.5 rounded-xl bg-red-950/60 border border-red-500/40 px-3.5 py-3 text-xs sm:text-sm text-red-200">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || loading}
                className="gold-button w-full py-4 px-6 rounded-xl font-heading font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>
                  {submitting
                    ? "Validando acesso..."
                    : "Iniciar Votação por Categorias"}
                </span>
                {!submitting && <ArrowRight className="w-5 h-5" />}
              </button>

              <div className="flex items-start gap-2.5 rounded-xl bg-blue-950/40 border border-blue-900/40 p-3 text-xs text-slate-400 leading-relaxed">
                <Lock className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-200">
                    Garantia de Anonimato:
                  </strong>{" "}
                  sua identificação bloqueia votos duplicados e voto em si
                  mesmo, mas seus votos são salvos separadamente{" "}
                  <strong className="text-slate-200">sem vínculo</strong> com
                  seu nome ou e-mail.
                </span>
              </div>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
