"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, UserCheck, X } from "lucide-react";
import { PublicCollaborator } from "./VotingContext";
import { getInitials } from "@/lib/constants";
import { normalizeSearch } from "@/lib/validation";

interface CollaboratorSearchSelectProps {
  collaborators: PublicCollaborator[];
  value: string;
  onChange: (id: string) => void;
  placeholder?: string;
  mode?: "voter" | "candidate";
}

export function CollaboratorSearchSelect({
  collaborators,
  value,
  onChange,
  placeholder = "Pesquise e selecione o seu nome...",
  mode = "voter",
}: CollaboratorSearchSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(
    () => (value ? collaborators.find((c) => c.id === value) || null : null),
    [collaborators, value]
  );

  const filtered = useMemo(() => {
    const q = normalizeSearch(query);
    if (!q) return collaborators;
    return collaborators.filter(
      (c) =>
        normalizeSearch(c.name).includes(q) ||
        normalizeSearch(c.department || "").includes(q)
    );
  }, [collaborators, query]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery("");
    }
  }, [open]);

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`w-full flex items-center justify-between gap-3 rounded-xl px-4 py-3.5 text-left transition-all border backdrop-blur-sm cursor-pointer ${
          open
            ? "bg-[#0E1C3A]/75 border-[#D4AF37]/70 ring-2 ring-[#D4AF37]/20"
            : selected
              ? "bg-[#0C1832]/65 border-[#D4AF37]/55 hover:border-[#D4AF37]"
              : "bg-[#091226]/55 border-blue-900/60 hover:border-blue-500/50"
        }`}
      >
        {selected ? (
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[#D4AF37]/30 to-blue-900/60 border border-[#D4AF37]/50 flex items-center justify-center text-xs font-heading font-bold text-[#F5D57A] shrink-0">
              {getInitials(selected.name)}
            </span>
            <div className="truncate">
              <div className="font-heading font-semibold text-white text-sm sm:text-base truncate">
                {selected.name}
              </div>
              {selected.department && (
                <div className="text-xs text-slate-400 truncate">
                  {selected.department}
                </div>
              )}
            </div>
          </div>
        ) : (
          <span className="text-slate-400 text-sm sm:text-base">
            {placeholder}
          </span>
        )}

        <div className="flex items-center gap-1.5 shrink-0">
          {selected && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.stopPropagation();
                  onChange("");
                }
              }}
              className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10"
              title="Limpar seleção"
            >
              <X className="w-4 h-4" />
            </span>
          )}
          <ChevronDown
            className={`w-5 h-5 text-[#D4AF37] transition-transform duration-200 ${
              open ? "rotate-180" : ""
            }`}
          />
        </div>
      </button>

      {open && (
        <div className="absolute z-50 mt-2 w-full rounded-2xl bg-[#081022] border border-[#D4AF37]/40 shadow-[0_20px_50px_rgba(0,0,0,0.85)] overflow-hidden">
          <div className="p-2.5 border-b border-blue-900/50 bg-[#0B152C]">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-[#D4AF37] absolute left-3.5 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Digite o nome para filtrar..."
                className="w-full bg-[#050A17] text-white placeholder-slate-400 text-sm rounded-lg pl-9 pr-8 py-2.5 border border-blue-900/60 focus:outline-none focus:border-[#D4AF37]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-2.5 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto p-1.5 divide-y divide-blue-950/40">
            {filtered.length === 0 ? (
              <div className="py-6 px-4 text-center text-sm text-slate-400">
                Nenhum colaborador encontrado para &ldquo;{query}&rdquo;.
              </div>
            ) : (
              filtered.map((collab) => {
                const isSelected = Boolean(value) && collab.id === value;
                const disabled = mode === "voter" && collab.hasVoted;
                return (
                  <button
                    key={collab.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      onChange(collab.id);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                      disabled
                        ? "opacity-50 cursor-not-allowed"
                        : isSelected
                          ? "bg-[#D4AF37]/15 text-[#F5D57A] cursor-pointer"
                          : "hover:bg-blue-950/70 text-slate-200 cursor-pointer"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-heading font-bold shrink-0 ${
                          isSelected
                            ? "bg-[#D4AF37] text-[#050811]"
                            : "bg-blue-950/90 text-blue-200 border border-blue-800/50"
                        }`}
                      >
                        {getInitials(collab.name)}
                      </span>
                      <div className="truncate">
                        <div className="font-heading font-semibold text-sm truncate">
                          {collab.name}
                        </div>
                        {collab.department && (
                          <div className="text-xs text-slate-400 truncate">
                            {collab.department}
                          </div>
                        )}
                      </div>
                    </div>

                    {disabled ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 bg-emerald-950/60 border border-emerald-700/40 px-2 py-0.5 rounded-full shrink-0">
                        <UserCheck className="w-3 h-3" />
                        Já votou
                      </span>
                    ) : isSelected ? (
                      <Check className="w-4 h-4 text-[#D4AF37] shrink-0" />
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
