"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Database,
  Download,
  Edit2,
  Eye,
  EyeOff,
  ImagePlus,
  Lock,
  LogOut,
  Medal,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Trophy,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { CategoryInfo, getInitials } from "@/lib/constants";
import { formatCPF, normalizeSearch } from "@/lib/validation";
import { HscBrand } from "@/components/HscBrand";
import { CategoryIcon } from "@/components/CategoryIcon";
import { useVoting } from "@/components/VotingContext";

interface RankingCandidate {
  candidateId: string;
  name: string;
  department: string;
  votes: number;
  percentage: number;
  rank: number | null;
  isFinalist: boolean;
  isLeader: boolean;
}

interface CategoryRanking {
  category: CategoryInfo;
  totalVotes: number;
  results: RankingCandidate[];
}

interface AdminCollaborator {
  id: string;
  name: string;
  department?: string;
  isDirectorOrPartner: boolean;
  expectedCpf?: string;
  expectedEmail?: string;
  hasVoted: boolean;
  votedDay?: string;
}

interface DashboardPayload {
  authenticated: boolean;
  storageMode: "firebase" | "firebase_pending_db" | "local";
  firebaseWarning?: string | null;
  settings: {
    companyName: string;
    editionYear: string;
    votingOpen: boolean;
    allowedEmailDomain: string;
    logoDataUrl: string;
    hasCustomPassword: boolean;
  };
  stats: {
    totalCollaborators: number;
    totalCandidates: number;
    votedCount: number;
    pendingCount: number;
    turnoutPercentage: number;
    totalBallotsCast: number;
  };
  collaborators: AdminCollaborator[];
  rankings: CategoryRanking[];
}

type AdminTab = "rankings" | "turnout" | "collaborators" | "settings";

export default function AdminDashboardPage() {
  const { refreshBootstrap } = useVoting();

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [data, setData] = useState<DashboardPayload | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>("rankings");

  // Rankings filters
  const [onlyTop3, setOnlyTop3] = useState(false);
  const [hideNamesMode, setHideNamesMode] = useState(false);

  // Turnout filters
  const [turnoutFilter, setTurnoutFilter] = useState<"all" | "voted" | "pending">("all");
  const [copiedPending, setCopiedPending] = useState(false);

  // Collaborators modal/editor
  const [collabSearch, setCollabSearch] = useState("");
  const [editingCollab, setEditingCollab] = useState<{
    id?: string;
    name: string;
    department: string;
    isDirectorOrPartner: boolean;
    expectedCpf: string;
    expectedEmail: string;
  } | null>(null);
  const [collabError, setCollabError] = useState("");
  const [savingCollab, setSavingCollab] = useState(false);

  // Settings form
  const [companyName, setCompanyName] = useState("HSC");
  const [editionYear, setEditionYear] = useState("2026");
  const [allowedEmailDomain, setAllowedEmailDomain] = useState("");
  const [logoDataUrl, setLogoDataUrl] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [settingsFeedback, setSettingsFeedback] = useState("");
  const [savingSettings, setSavingSettings] = useState(false);

  // Reset form
  const [resetConfirmText, setResetConfirmText] = useState("");
  const [resetting, setResetting] = useState(false);

  const fetchDashboard = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      if (res.status === 401) {
        setAuthenticated(false);
        setData(null);
        return;
      }
      if (res.ok) {
        const payload = (await res.json()) as DashboardPayload;
        setAuthenticated(true);
        setData(payload);
        setCompanyName(payload.settings.companyName);
        setEditionYear(payload.settings.editionYear);
        setAllowedEmailDomain(payload.settings.allowedEmailDomain);
        setLogoDataUrl(payload.settings.logoDataUrl);
      }
    } finally {
      setCheckingAuth(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setLoginError(json.error || "Senha inválida.");
        return;
      }
      setPassword("");
      await fetchDashboard();
    } catch {
      setLoginError("Erro de conexão ao autenticar.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
    setData(null);
  }

  async function handleToggleVotingOpen() {
    if (!data) return;
    const nextState = !data.settings.votingOpen;
    await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ votingOpen: nextState }),
    });
    await fetchDashboard();
    await refreshBootstrap();
  }

  function exportRankingsCsv() {
    if (!data) return;
    const rows = [
      ["Categoria", "Posicao", "Colaborador", "Setor", "Votos", "Percentual", "Status"],
    ];
    for (const group of data.rankings) {
      for (const item of group.results) {
        rows.push([
          group.category.title,
          item.rank ? `${item.rank}º` : "-",
          item.name,
          item.department || "",
          String(item.votes),
          `${item.percentage}%`,
          item.isLeader
            ? "1º Lugar (Líder)"
            : item.isFinalist
              ? "Top 3 Finalista"
              : "",
        ]);
      }
    }
    const csvContent =
      "\uFEFF" +
      rows
        .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(";"))
        .join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `apuracao-melhores-hsc-${data.settings.editionYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleCopyPendingNames() {
    if (!data) return;
    const pending = data.collaborators
      .filter((c) => !c.hasVoted)
      .map((c) => `• ${c.name}`)
      .join("\n");
    navigator.clipboard.writeText(pending);
    setCopiedPending(true);
    setTimeout(() => setCopiedPending(false), 2500);
  }

  async function handleSaveCollaborator(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCollab) return;
    setCollabError("");
    setSavingCollab(true);
    try {
      const res = await fetch("/api/admin/collaborators", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upsert",
          ...editingCollab,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setCollabError(json.error || "Erro ao salvar colaborador.");
        return;
      }
      setEditingCollab(null);
      await fetchDashboard();
      await refreshBootstrap();
    } catch {
      setCollabError("Erro de rede ao salvar colaborador.");
    } finally {
      setSavingCollab(false);
    }
  }

  async function handleQuickToggleDirector(collab: AdminCollaborator) {
    await fetch("/api/admin/collaborators", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "upsert",
        id: collab.id,
        name: collab.name,
        department: collab.department || "",
        isDirectorOrPartner: !collab.isDirectorOrPartner,
        expectedCpf: collab.expectedCpf || "",
        expectedEmail: collab.expectedEmail || "",
      }),
    });
    await fetchDashboard();
    await refreshBootstrap();
  }

  async function handleDeleteCollaborator(collab: AdminCollaborator) {
    if (
      !window.confirm(
        `Remover "${collab.name}" da lista de colaboradores da HSC?`
      )
    ) {
      return;
    }
    const res = await fetch("/api/admin/collaborators", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete", id: collab.id }),
    });
    const json = await res.json();
    if (!res.ok) {
      alert(json.error || "Não foi possível remover.");
      return;
    }
    await fetchDashboard();
    await refreshBootstrap();
  }

  function handleLogoFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 800 * 1024) {
      alert("Escolha uma imagem de até 800 KB (PNG, SVG ou WebP).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsFeedback("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          editionYear,
          allowedEmailDomain,
          logoDataUrl,
          newAdminPassword: newAdminPassword || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSettingsFeedback(json.error || "Erro ao salvar configurações.");
        return;
      }
      setNewAdminPassword("");
      setSettingsFeedback("Configurações salvas com sucesso!");
      await fetchDashboard();
      await refreshBootstrap();
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleResetElection(e: React.FormEvent) {
    e.preventDefault();
    setResetting(true);
    try {
      const res = await fetch("/api/admin/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmText: resetConfirmText }),
      });
      const json = await res.json();
      if (!res.ok) {
        alert(json.error || "Erro ao zerar urna.");
        return;
      }
      setResetConfirmText("");
      await fetchDashboard();
      await refreshBootstrap();
      alert("Urna zerada com sucesso! Todos os colaboradores estão aptos a votar novamente.");
    } finally {
      setResetting(false);
    }
  }

  const filteredTurnoutList = useMemo(() => {
    if (!data) return [];
    return data.collaborators.filter((c) => {
      if (turnoutFilter === "voted") return c.hasVoted;
      if (turnoutFilter === "pending") return !c.hasVoted;
      return true;
    });
  }, [data, turnoutFilter]);

  const filteredAdminCollabs = useMemo(() => {
    if (!data) return [];
    const q = normalizeSearch(collabSearch);
    if (!q) return data.collaborators;
    return data.collaborators.filter(
      (c) =>
        normalizeSearch(c.name).includes(q) ||
        normalizeSearch(c.department || "").includes(q)
    );
  }, [data, collabSearch]);

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-2 border-[#D4AF37] border-t-transparent animate-spin" />
      </div>
    );
  }

  // Login Screen
  if (!authenticated || !data) {
    return (
      <div className="min-h-screen flex flex-col justify-between px-4 py-8">
        <div className="max-w-5xl w-full mx-auto">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-heading font-semibold text-slate-400 hover:text-[#F5D57A] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para a Votação</span>
          </Link>
        </div>

        <div className="max-w-md w-full mx-auto glass-panel gold-border-glow rounded-3xl p-7 sm:p-9 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/50 flex items-center justify-center mx-auto text-[#F5D57A]">
              <Lock className="w-7 h-7" />
            </div>
            <h1 className="font-heading text-2xl font-extrabold text-white pt-1">
              Painel Administrativo HSC
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Acesso restrito à comissão organizadora para apuração dos
              finalistas e gestão da votação.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-heading font-semibold uppercase tracking-wider text-slate-300">
                Senha do Administrador
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Digite a senha administrativa..."
                className="w-full rounded-xl bg-[#091226] border border-blue-900/70 focus:border-[#D4AF37] focus:outline-none px-4 py-3.5 text-white text-sm"
              />
            </div>

            {loginError && (
              <p className="text-xs text-red-300 bg-red-950/60 border border-red-500/40 rounded-lg px-3 py-2">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="gold-button w-full py-3.5 rounded-xl font-heading font-bold text-sm sm:text-base cursor-pointer"
            >
              {loggingIn ? "Entrando..." : "Acessar Apuração"}
            </button>
          </form>
        </div>

        <div className="text-center text-xs text-slate-600">
          Melhores do Ano HSC • Apuração Anônima
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col pb-16">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 border-b border-blue-900/40 bg-[#050811]/90 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <HscBrand
              compact
              logoDataUrl={data.settings.logoDataUrl}
              companyName={data.settings.companyName}
              editionYear={data.settings.editionYear}
            />
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-heading font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#D4AF37]/15 text-[#F5D57A] border border-[#D4AF37]/40">
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span
              className={`hidden md:inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border ${
                data.storageMode === "firebase"
                  ? "bg-emerald-950/50 border-emerald-600/40 text-emerald-300"
                  : data.storageMode === "firebase_pending_db"
                    ? "bg-amber-950/60 border-amber-500/40 text-amber-300"
                    : "bg-blue-950/60 border-blue-700/40 text-blue-200"
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              {data.storageMode === "firebase"
                ? "Firebase Conectado"
                : data.storageMode === "firebase_pending_db"
                  ? "Firebase: Liberar Regras"
                  : "Banco Local (Dev)"}
            </span>

            <button
              type="button"
              onClick={fetchDashboard}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-950/60 border border-blue-800/50 hover:border-[#D4AF37]/50 text-xs font-heading font-semibold text-slate-200 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#D4AF37] ${
                  refreshing ? "animate-spin" : ""
                }`}
              />
              <span className="hidden sm:inline">Atualizar</span>
            </button>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0A1328] border border-blue-900/60 hover:border-blue-500/50 text-xs font-heading font-semibold text-slate-300"
            >
              <span>Ver Site</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl hover:bg-red-950/50 text-xs font-heading font-semibold text-slate-400 hover:text-red-300 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
        {data.firebaseWarning && (
          <div className="rounded-2xl bg-amber-950/60 border border-amber-500/40 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-200">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <strong className="font-heading text-amber-100">
                Ação pendente no Console do Firebase:
              </strong>{" "}
              {data.firebaseWarning}
            </div>
          </div>
        )}

        {/* KPI Summary Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-panel rounded-2xl p-5 space-y-2">
            <span className="text-xs font-heading uppercase tracking-wider text-slate-400">
              Participação Geral
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-heading text-3xl font-extrabold text-white">
                {data.stats.votedCount}
              </span>
              <span className="text-sm text-slate-400">
                / {data.stats.totalCollaborators} ({data.stats.turnoutPercentage}%)
              </span>
            </div>
            <div className="h-2 rounded-full bg-blue-950 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#D4AF37] to-[#F5D57A] transition-all duration-500"
                style={{ width: `${Math.min(100, data.stats.turnoutPercentage)}%` }}
              />
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-5 space-y-2">
            <span className="text-xs font-heading uppercase tracking-wider text-slate-400">
              Pendentes de Voto
            </span>
            <div className="font-heading text-3xl font-extrabold text-[#F5D57A]">
              {data.stats.pendingCount}
            </div>
            <p className="text-xs text-slate-400">
              Colaboradores que ainda não votaram
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-5 space-y-2">
            <span className="text-xs font-heading uppercase tracking-wider text-slate-400">
              Candidatos Elegíveis
            </span>
            <div className="font-heading text-3xl font-extrabold text-white">
              {data.stats.totalCandidates}
            </div>
            <p className="text-xs text-slate-400">
              Diretores/sócios ocultos das listas
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-heading uppercase tracking-wider text-slate-400">
                Status da Urna
              </span>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-heading font-bold px-2.5 py-0.5 rounded-full ${
                  data.settings.votingOpen
                    ? "bg-emerald-950/80 text-emerald-300 border border-emerald-500/40"
                    : "bg-red-950/80 text-red-300 border border-red-500/40"
                }`}
              >
                {data.settings.votingOpen ? "Aberta" : "Encerrada"}
              </span>
            </div>

            <button
              type="button"
              onClick={handleToggleVotingOpen}
              className="w-full py-2 px-3 rounded-xl border border-blue-800/60 bg-blue-950/50 hover:border-[#D4AF37]/60 text-xs font-heading font-semibold text-white transition-colors cursor-pointer"
            >
              {data.settings.votingOpen
                ? "Encerrar Votação Agora"
                : "Reabrir Votação"}
            </button>
          </div>
        </section>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-blue-900/40 pb-3">
          {[
            { id: "rankings", label: "Ranking & Finalistas", icon: Trophy },
            {
              id: "turnout",
              label: `Participação (${data.stats.votedCount}/${data.stats.totalCollaborators})`,
              icon: UserCheck,
            },
            {
              id: "collaborators",
              label: "Colaboradores & Diretores",
              icon: Users,
            },
            {
              id: "settings",
              label: "Logo HSC & Configurações",
              icon: Settings,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as AdminTab)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-heading font-bold text-xs sm:text-sm transition-all cursor-pointer ${
                  active
                    ? "bg-[#D4AF37] text-[#050811] shadow-[0_6px_20px_-4px_rgba(212,175,55,0.5)]"
                    : "bg-[#091226] text-slate-300 border border-blue-950 hover:border-blue-700"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: RANKINGS & TOP 3 FINALISTS */}
        {activeTab === "rankings" && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-white">
                  Apuração por Categoria
                </h2>
                <p className="text-xs sm:text-sm text-slate-400">
                  Os 3 mais votados de cada categoria são destacados como
                  finalistas oficiais.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOnlyTop3((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-heading font-semibold border transition-colors cursor-pointer ${
                    onlyTop3
                      ? "bg-[#D4AF37]/20 border-[#D4AF37] text-[#F5D57A]"
                      : "bg-[#091226] border-blue-900/60 text-slate-300"
                  }`}
                >
                  <Medal className="w-3.5 h-3.5" />
                  <span>{onlyTop3 ? "Mostrando Top 3" : "Filtrar só Top 3"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setHideNamesMode((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-heading font-semibold bg-[#091226] border border-blue-900/60 hover:border-[#D4AF37]/50 text-slate-300 cursor-pointer"
                >
                  {hideNamesMode ? (
                    <>
                      <Eye className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Revelar Nomes</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                      <span>Modo Suspense</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={exportRankingsCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-heading font-semibold bg-blue-950/70 border border-blue-700/50 hover:border-[#D4AF37]/60 text-white cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Exportar CSV</span>
                </button>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              {data.rankings.map((group) => {
                const visibleList = onlyTop3
                  ? group.results.filter((r) => r.isFinalist)
                  : group.results.filter((r) => r.votes > 0 || !onlyTop3).slice(0, 12);

                return (
                  <div
                    key={group.category.slug}
                    className="glass-panel rounded-3xl p-6 space-y-5 border border-blue-900/50"
                  >
                    <div className="flex items-start justify-between gap-3 border-b border-blue-950/80 pb-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#D4AF37]/25 to-blue-950 border border-[#D4AF37]/50 flex items-center justify-center text-[#F5D57A] shrink-0">
                          <CategoryIcon
                            name={group.category.iconName}
                            className="w-6 h-6"
                          />
                        </div>
                        <div>
                          <span className="text-[11px] font-heading font-bold uppercase tracking-wider text-[#D4AF37]">
                            Categoria 0{group.category.order}
                          </span>
                          <h3 className="font-heading text-xl font-extrabold text-white">
                            {group.category.title}
                          </h3>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="font-heading text-xl font-extrabold text-white">
                          {group.totalVotes}
                        </span>
                        <div className="text-[11px] text-slate-400">
                          {group.totalVotes === 1 ? "voto" : "votos"}
                        </div>
                      </div>
                    </div>

                    {group.totalVotes === 0 ? (
                      <div className="py-10 text-center text-sm text-slate-400">
                        Nenhum voto registrado nesta categoria ainda.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {visibleList.map((cand, index) => {
                          const isFirst = cand.rank === 1;
                          const isSecond = cand.rank === 2;
                          const isThird = cand.rank === 3;

                          return (
                            <div
                              key={cand.candidateId}
                              className={`rounded-2xl p-3.5 border transition-all ${
                                isFirst
                                  ? "bg-gradient-to-r from-[#D4AF37]/20 via-[#102247] to-[#081126] border-[#D4AF37]/70"
                                  : cand.isFinalist
                                    ? "bg-[#0B1733] border-blue-600/40"
                                    : "bg-[#070E20]/70 border-blue-950/50"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-3 mb-2">
                                <div className="flex items-center gap-3 min-w-0">
                                  <span
                                    className={`w-7 h-7 rounded-lg font-heading font-extrabold text-xs flex items-center justify-center shrink-0 ${
                                      isFirst
                                        ? "bg-[#D4AF37] text-[#050811]"
                                        : isSecond
                                          ? "bg-slate-300 text-slate-900"
                                          : isThird
                                            ? "bg-amber-700 text-amber-100"
                                            : "bg-blue-950 text-slate-400"
                                    }`}
                                  >
                                    {cand.rank ? `${cand.rank}º` : index + 1}
                                  </span>

                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span
                                        className={`font-heading font-bold text-sm sm:text-base truncate ${
                                          hideNamesMode
                                            ? "blur-sm select-none"
                                            : isFirst
                                              ? "text-[#F5D57A]"
                                              : "text-white"
                                        }`}
                                      >
                                        {cand.name}
                                      </span>
                                      {isFirst && (
                                        <Crown className="w-4 h-4 text-[#D4AF37] shrink-0" />
                                      )}
                                      {cand.isFinalist && (
                                        <span className="hidden sm:inline-block text-[10px] font-heading font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#D4AF37]/15 text-[#F5D57A] border border-[#D4AF37]/30">
                                          Finalista
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="text-right shrink-0">
                                  <span className="font-heading font-extrabold text-sm sm:text-base text-white">
                                    {cand.votes}
                                  </span>
                                  <span className="text-xs text-slate-400 ml-1">
                                    ({cand.percentage}%)
                                  </span>
                                </div>
                              </div>

                              <div className="h-1.5 rounded-full bg-[#040812] overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all duration-500 ${
                                    isFirst
                                      ? "bg-gradient-to-r from-[#D4AF37] to-[#F5D57A]"
                                      : cand.isFinalist
                                        ? "bg-blue-500"
                                        : "bg-blue-900"
                                  }`}
                                  style={{ width: `${cand.percentage}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 2: TURNOUT (WHO VOTED VS WHO HASN'T - ZERO VOTE LINK) */}
        {activeTab === "turnout" && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-xl font-bold text-white">
                  Acompanhamento de Participação
                </h2>
                <p className="text-xs sm:text-sm text-slate-400">
                  Controle quem já depositou o voto na urna (sem qualquer
                  vínculo com os candidatos escolhidos).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(["all", "pending", "voted"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setTurnoutFilter(f)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-heading font-semibold border cursor-pointer ${
                      turnoutFilter === f
                        ? "bg-[#132959] border-[#D4AF37]/60 text-[#F5D57A]"
                        : "bg-[#091226] border-blue-950 text-slate-400"
                    }`}
                  >
                    {f === "all"
                      ? `Todos (${data.stats.totalCollaborators})`
                      : f === "pending"
                        ? `Faltam Votar (${data.stats.pendingCount})`
                        : `Já Votaram (${data.stats.votedCount})`}
                  </button>
                ))}

                {data.stats.pendingCount > 0 && (
                  <button
                    type="button"
                    onClick={handleCopyPendingNames}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/50 text-[#F5D57A] text-xs font-heading font-semibold hover:bg-[#D4AF37]/25 cursor-pointer"
                  >
                    {copiedPending ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Lista Copiada!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar Pendentes</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredTurnoutList.map((collab) => (
                <div
                  key={collab.id}
                  className="glass-panel rounded-2xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-full bg-blue-950 border border-blue-800/60 flex items-center justify-center font-heading font-bold text-xs text-blue-200 shrink-0">
                      {getInitials(collab.name)}
                    </span>
                    <div className="min-w-0">
                      <div className="font-heading font-bold text-sm text-white truncate">
                        {collab.name}
                      </div>
                      {collab.isDirectorOrPartner && (
                        <span className="text-[11px] text-[#D4AF37]">
                          Diretor / Sócio (Apenas votante)
                        </span>
                      )}
                    </div>
                  </div>

                  {collab.hasVoted ? (
                    <span className="inline-flex items-center gap-1 text-xs font-heading font-semibold px-2.5 py-1 rounded-full bg-emerald-950/70 text-emerald-300 border border-emerald-500/30 shrink-0">
                      <Check className="w-3.5 h-3.5" />
                      Já votou
                    </span>
                  ) : (
                    <span className="inline-flex items-center text-xs font-heading font-medium px-2.5 py-1 rounded-full bg-amber-950/50 text-amber-300 border border-amber-500/30 shrink-0">
                      Pendente
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 3: COLLABORATORS, DIRECTORS & OPTIONAL CPF/EMAIL PRE-REGISTRATION */}
        {activeTab === "collaborators" && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-xl font-bold text-white">
                  Gestão de Colaboradores e Elegibilidade
                </h2>
                <p className="text-xs sm:text-sm text-slate-400">
                  Marque Diretores/Sócios (votam mas não são candidatos) ou
                  cadastre CPF/e-mail específico por colaborador se desejar.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setCollabError("");
                  setEditingCollab({
                    name: "",
                    department: "",
                    isDirectorOrPartner: false,
                    expectedCpf: "",
                    expectedEmail: "",
                  });
                }}
                className="gold-button inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-heading font-bold text-xs sm:text-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Adicionar Colaborador</span>
              </button>
            </div>

            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-[#D4AF37] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={collabSearch}
                onChange={(e) => setCollabSearch(e.target.value)}
                placeholder="Buscar colaborador..."
                className="w-full rounded-xl bg-[#091226] border border-blue-900/70 focus:border-[#D4AF37] focus:outline-none pl-10 pr-4 py-2.5 text-sm text-white"
              />
            </div>

            {/* Modal / Inline Form for Adding or Editing Collaborator */}
            {editingCollab && (
              <form
                onSubmit={handleSaveCollaborator}
                className="glass-panel gold-border-glow rounded-2xl p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-heading text-lg font-bold text-white">
                    {editingCollab.id
                      ? `Editar: ${editingCollab.name}`
                      : "Novo Colaborador / Diretor"}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingCollab(null)}
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-heading text-slate-300">
                      Nome Completo *
                    </label>
                    <input
                      type="text"
                      required
                      value={editingCollab.name}
                      onChange={(e) =>
                        setEditingCollab({
                          ...editingCollab,
                          name: e.target.value,
                        })
                      }
                      placeholder="Ex: JOÃO SILVA"
                      className="w-full rounded-xl bg-[#070E20] border border-blue-900/70 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-heading text-slate-300">
                      Área / Setor (opcional)
                    </label>
                    <input
                      type="text"
                      value={editingCollab.department}
                      onChange={(e) =>
                        setEditingCollab({
                          ...editingCollab,
                          department: e.target.value,
                        })
                      }
                      placeholder="Ex: Comercial, Tecnologia..."
                      className="w-full rounded-xl bg-[#070E20] border border-blue-900/70 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>

                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-xs font-heading text-slate-300">
                      E-mail corporativo vinculado (opcional — trava exata por colaborador)
                    </label>
                    <input
                      type="email"
                      value={editingCollab.expectedEmail}
                      onChange={(e) =>
                        setEditingCollab({
                          ...editingCollab,
                          expectedEmail: e.target.value,
                        })
                      }
                      placeholder="nome@hsc.com.br (deixe vazio para aceitar qualquer e-mail corporativo único)"
                      className="w-full rounded-xl bg-[#070E20] border border-blue-900/70 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-3 pt-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={editingCollab.isDirectorOrPartner}
                    onChange={(e) =>
                      setEditingCollab({
                        ...editingCollab,
                        isDirectorOrPartner: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-[#D4AF37]"
                  />
                  <span className="text-sm text-slate-200">
                    <strong>Diretor ou Sócio</strong> (pode entrar e votar, mas{" "}
                    <strong>não aparece como candidato</strong> nas categorias)
                  </span>
                </label>

                {collabError && (
                  <p className="text-xs text-red-300 bg-red-950/60 border border-red-500/40 rounded-lg px-3 py-2">
                    {collabError}
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingCollab(null)}
                    className="px-4 py-2 rounded-xl border border-blue-900 text-xs font-heading font-semibold text-slate-300"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={savingCollab}
                    className="gold-button px-5 py-2 rounded-xl text-xs font-heading font-bold cursor-pointer"
                  >
                    {savingCollab ? "Salvando..." : "Salvar Colaborador"}
                  </button>
                </div>
              </form>
            )}

            {/* Collaborators Table */}
            <div className="glass-panel rounded-2xl overflow-hidden border border-blue-900/50">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#081022] border-b border-blue-900/50 text-xs font-heading uppercase text-slate-400">
                    <tr>
                      <th className="py-3.5 px-4">Colaborador</th>
                      <th className="py-3.5 px-4">Papel na Votação</th>
                      <th className="py-3.5 px-4">Validação Pré-Fixada</th>
                      <th className="py-3.5 px-4 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-blue-950/60">
                    {filteredAdminCollabs.map((c) => (
                      <tr key={c.id} className="hover:bg-blue-950/20">
                        <td className="py-3 px-4">
                          <div className="font-heading font-bold text-white">
                            {c.name}
                          </div>
                          {c.department && (
                            <div className="text-xs text-slate-400">
                              {c.department}
                            </div>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => handleQuickToggleDirector(c)}
                            className={`text-xs font-heading font-semibold px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                              c.isDirectorOrPartner
                                ? "bg-amber-950/60 border-[#D4AF37]/50 text-[#F5D57A]"
                                : "bg-blue-950/60 border-blue-800/50 text-blue-200 hover:border-[#D4AF37]/40"
                            }`}
                            title="Clique para alternar entre Candidato e Diretor/Sócio"
                          >
                            {c.isDirectorOrPartner
                              ? "Diretor/Sócio (Só vota)"
                              : "Colaborador (Candidato)"}
                          </button>
                        </td>

                        <td className="py-3 px-4 text-xs text-slate-400">
                          {c.expectedEmail ? (
                            <div>{c.expectedEmail}</div>
                          ) : (
                            <span className="text-slate-500">
                              E-mail corporativo único
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4 text-right space-x-1">
                          <button
                            type="button"
                            onClick={() => {
                              setCollabError("");
                              setEditingCollab({
                                id: c.id,
                                name: c.name,
                                department: c.department || "",
                                isDirectorOrPartner: c.isDirectorOrPartner,
                                expectedCpf: c.expectedCpf || "",
                                expectedEmail: c.expectedEmail || "",
                              });
                            }}
                            className="inline-flex items-center justify-center p-2 rounded-lg hover:bg-blue-950 text-slate-300 hover:text-[#F5D57A]"
                            title="Editar"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          {!c.hasVoted && (
                            <button
                              type="button"
                              onClick={() => handleDeleteCollaborator(c)}
                              className="inline-flex items-center justify-center p-2 rounded-lg hover:bg-red-950/60 text-slate-400 hover:text-red-300"
                              title="Remover"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* TAB 4: BRANDING (LOGO UPLOAD) & SETTINGS */}
        {activeTab === "settings" && (
          <div className="grid lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSaveSettings}
              className="lg:col-span-7 glass-panel rounded-3xl p-6 sm:p-7 space-y-5"
            >
              <h2 className="font-heading text-xl font-bold text-white">
                Identidade Visual & Configurações
              </h2>

              {/* Logo Upload */}
              <div className="rounded-2xl bg-[#070E20] border border-blue-900/60 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="font-heading font-bold text-sm text-white">
                      Logo Oficial da Empresa
                    </div>
                    <p className="text-xs text-slate-400">
                      Envie o logo da HSC (PNG transparente ou SVG) aqui ou
                      adicione o arquivo <code>public/logo.png</code> no projeto.
                    </p>
                  </div>

                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/50 text-[#F5D57A] text-xs font-heading font-semibold hover:bg-[#D4AF37]/25 cursor-pointer shrink-0">
                    <ImagePlus className="w-4 h-4" />
                    <span>Enviar Logo</span>
                    <input
                      type="file"
                      accept="image/png,image/svg+xml,image/webp,image/jpeg"
                      onChange={handleLogoFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {logoDataUrl && (
                  <div className="flex items-center justify-between pt-2 border-t border-blue-950">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={logoDataUrl}
                      alt="Preview Logo"
                      className="h-12 object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setLogoDataUrl("")}
                      className="text-xs text-red-300 hover:underline"
                    >
                      Remover logo customizado
                    </button>
                  </div>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-heading text-slate-300">
                    Nome da Empresa
                  </label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full rounded-xl bg-[#091226] border border-blue-900/70 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-heading text-slate-300">
                    Ano da Edição
                  </label>
                  <input
                    type="text"
                    value={editionYear}
                    onChange={(e) => setEditionYear(e.target.value)}
                    className="w-full rounded-xl bg-[#091226] border border-blue-900/70 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-heading text-slate-300">
                  Restringir domínio de E-mail Corporativo (opcional)
                </label>
                <input
                  type="text"
                  value={allowedEmailDomain}
                  onChange={(e) => setAllowedEmailDomain(e.target.value)}
                  placeholder="Ex: hsc.com.br (deixe em branco para aceitar qualquer e-mail válido)"
                  className="w-full rounded-xl bg-[#091226] border border-blue-900/70 px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-heading text-slate-300">
                  Alterar Senha do Painel Admin (opcional)
                </label>
                <input
                  type="password"
                  value={newAdminPassword}
                  onChange={(e) => setNewAdminPassword(e.target.value)}
                  placeholder="Preencha apenas se desejar trocar a senha atual"
                  className="w-full rounded-xl bg-[#091226] border border-blue-900/70 px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              {settingsFeedback && (
                <p className="text-xs text-emerald-300 bg-emerald-950/60 border border-emerald-500/40 rounded-xl px-3.5 py-2.5">
                  {settingsFeedback}
                </p>
              )}

              <button
                type="submit"
                disabled={savingSettings}
                className="gold-button px-6 py-3 rounded-xl font-heading font-bold text-sm cursor-pointer"
              >
                {savingSettings ? "Salvando..." : "Salvar Alterações"}
              </button>
            </form>

            {/* Danger Zone: Reset Test Votes */}
            <div className="lg:col-span-5 space-y-6">
              <form
                onSubmit={handleResetElection}
                className="glass-panel rounded-3xl p-6 border border-red-500/30 space-y-4"
              >
                <div className="flex items-center gap-2.5 text-red-300">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  <h3 className="font-heading text-lg font-bold">
                    Zerar Urna (Pós-Testes)
                  </h3>
                </div>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Use esta opção caso tenha feito votos de teste antes de
                  divulgar o link oficial para a equipe. Isso apagará todos os
                  votos atuais e liberará os 26 colaboradores para votarem
                  novamente (mantendo cadastros e logo).
                </p>

                <input
                  type="text"
                  value={resetConfirmText}
                  onChange={(e) => setResetConfirmText(e.target.value)}
                  placeholder='Digite "ZERAR" para habilitar'
                  className="w-full rounded-xl bg-[#091226] border border-red-900/60 px-3.5 py-2.5 text-sm text-white"
                />

                <button
                  type="submit"
                  disabled={
                    resetting ||
                    resetConfirmText.trim().toUpperCase() !== "ZERAR"
                  }
                  className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-heading font-bold text-sm transition-colors cursor-pointer"
                >
                  {resetting ? "Zerando urna..." : "Zerar Todos os Votos"}
                </button>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

