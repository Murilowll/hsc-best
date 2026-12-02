"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, Lock, ShieldCheck } from "lucide-react";
import { HscBrand } from "@/components/HscBrand";
import { useVoting } from "@/components/VotingContext";

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  domain:
    "Acesso permitido apenas para contas Google corporativas dos domínios @hscbrasil.com.br ou @hsclabs.com.",
  already_voted:
    "Esta conta corporativa já registrou sua participação na votação Melhores do Ano HSC.",
  cancelled:
    "Login cancelado. Clique no botão abaixo para entrar com sua conta corporativa.",
  closed: "A votação está encerrada no momento.",
  unverified: "Sua conta Google precisa ter o e-mail verificado.",
  invalid_state:
    "Sessão de login expirada. Tente entrar novamente com o Google.",
  config:
    "As chaves do Google SSO ainda não estão configuradas no ambiente.",
  token_failed:
    "Não foi possível concluir a autenticação com o Google. Verifique se a URL de redirecionamento foi cadastrada no Google Cloud.",
  profile_failed:
    "Não foi possível ler seu perfil corporativo do Google. Tente novamente.",
  failed:
    "Ocorreu um erro inesperado ao autenticar com o Google. Tente novamente.",
};

function GoogleLogoIcon() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function HomeContent() {
  const searchParams = useSearchParams();
  const { settings, clearSelections } = useVoting();
  const [redirecting, setRedirecting] = useState(false);

  const authErrorCode = searchParams.get("auth_error") || "";
  const errorMessage = authErrorCode
    ? AUTH_ERROR_MESSAGES[authErrorCode] || AUTH_ERROR_MESSAGES.failed
    : "";

  useEffect(() => {
    clearSelections();
  }, [clearSelections]);

  function handleGoogleLogin() {
    setRedirecting(true);
    clearSelections();
    window.location.href = "/api/auth/google";
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-start px-4 pt-10 sm:pt-14 pb-12">
      <div className="w-full max-w-md space-y-8">
        {/* Brand Top */}
        <div className="flex justify-center">
          <HscBrand
            logoDataUrl={settings.logoDataUrl}
            companyName={settings.companyName}
            editionYear={settings.editionYear}
          />
        </div>

        {/* Centered Google SSO Block (Transparent over Gold Dust) */}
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
            <div className="space-y-6">
              <div className="space-y-2 text-center sm:text-left">
                <span className="text-xs font-heading font-bold uppercase tracking-wider text-[#D4AF37]">
                  Acesso Corporativo SSO
                </span>
                <h1 className="font-heading text-2xl sm:text-3xl font-bold text-white">
                  Comece sua votação
                </h1>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Entre com sua conta Google corporativa da HSC para liberar sua
                  cédula anônima nas 4 categorias.
                </p>
              </div>

              {errorMessage && (
                <div className="flex items-start gap-2.5 rounded-xl bg-red-950/70 backdrop-blur-sm border border-red-500/45 px-4 py-3.5 text-xs sm:text-sm text-red-200 leading-relaxed">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <button
                type="button"
                disabled={redirecting}
                onClick={handleGoogleLogin}
                className="w-full py-4 px-6 rounded-xl bg-white hover:bg-slate-100 active:scale-[0.99] disabled:opacity-60 text-[#0A1020] font-heading font-bold text-base flex items-center justify-center gap-3 shadow-[0_10px_30px_-8px_rgba(255,255,255,0.3)] transition-all cursor-pointer"
              >
                <GoogleLogoIcon />
                <span>
                  {redirecting
                    ? "Redirecionando para o Google..."
                    : "Entrar com Google"}
                </span>
              </button>

              <div className="flex items-center justify-center gap-2 text-xs text-slate-300">
                <ShieldCheck className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span>
                  Permitido apenas{" "}
                  <strong className="text-[#F5D57A]">@hscbrasil.com.br</strong>{" "}
                  ou <strong className="text-[#F5D57A]">@hsclabs.com</strong>
                </span>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl bg-blue-950/35 backdrop-blur-sm border border-blue-900/40 p-3.5 text-xs text-slate-400 leading-relaxed">
                <Lock className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-200">
                    Garantia de Anonimato:
                  </strong>{" "}
                  o login Google valida que você faz parte da HSC e bloqueia
                  votos duplicados ou em si mesmo, mas seus votos são gravados
                  separadamente{" "}
                  <strong className="text-slate-200">sem nenhum vínculo</strong>{" "}
                  com sua conta.
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-10 h-10 rounded-full border-2 border-[#D4AF37] border-t-transparent animate-spin" />
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
