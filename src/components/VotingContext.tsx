"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export interface PublicCollaborator {
  id: string;
  name: string;
  department: string;
  isDirectorOrPartner: boolean;
  hasVoted: boolean;
  hasRegisteredCpf: boolean;
  hasRegisteredEmail: boolean;
}

export interface PublicSettings {
  companyName: string;
  editionYear: string;
  votingOpen: boolean;
  allowedEmailDomain: string;
  logoDataUrl: string;
}

interface VotingContextValue {
  loading: boolean;
  settings: PublicSettings;
  collaborators: PublicCollaborator[];
  activeVoter: { id: string; name: string } | null;
  selections: Record<string, string>;
  setActiveVoter: (voter: { id: string; name: string } | null) => void;
  setSelection: (categorySlug: string, candidateId: string) => void;
  clearSelections: () => void;
  refreshBootstrap: () => Promise<void>;
}

const DEFAULT_SETTINGS: PublicSettings = {
  companyName: "HSC",
  editionYear: "2026",
  votingOpen: true,
  allowedEmailDomain: "",
  logoDataUrl: "",
};

const STORAGE_KEY = "hsc_melhores_selections_v1";

const VotingContext = createContext<VotingContextValue | undefined>(undefined);

export function VotingProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<PublicSettings>(DEFAULT_SETTINGS);
  const [collaborators, setCollaborators] = useState<PublicCollaborator[]>([]);
  const [activeVoter, setActiveVoterState] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [selections, setSelections] = useState<Record<string, string>>({});

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        setSelections(JSON.parse(saved));
      }
    } catch {
      // ignore sessionStorage errors
    }
  }, []);

  const refreshBootstrap = useCallback(async () => {
    try {
      const res = await fetch("/api/public/bootstrap", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setSettings(data.settings);
        setCollaborators(data.collaborators || []);
        setActiveVoterState(data.activeVoter || null);

        // If activeVoter changed or has self-vote in stored selections, sanitize it
        if (data.activeVoter) {
          setSelections((prev) => {
            const cleaned = { ...prev };
            let modified = false;
            for (const [k, v] of Object.entries(cleaned)) {
              if (v === data.activeVoter.id) {
                delete cleaned[k];
                modified = true;
              }
            }
            if (modified) {
              try {
                sessionStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
              } catch {}
            }
            return cleaned;
          });
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  const setActiveVoter = useCallback(
    (voter: { id: string; name: string } | null) => {
      setActiveVoterState(voter);
      if (!voter) {
        setSelections({});
        try {
          sessionStorage.removeItem(STORAGE_KEY);
        } catch {}
      } else {
        // Ensure voter cannot keep a previous selection of themselves
        setSelections((prev) => {
          const next = { ...prev };
          for (const key of Object.keys(next)) {
            if (next[key] === voter.id) delete next[key];
          }
          try {
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
          } catch {}
          return next;
        });
      }
    },
    []
  );

  const setSelection = useCallback(
    (categorySlug: string, candidateId: string) => {
      setSelections((prev) => {
        const next = { ...prev };
        if (!candidateId) {
          delete next[categorySlug];
        } else {
          next[categorySlug] = candidateId;
        }
        try {
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
    },
    []
  );

  const clearSelections = useCallback(() => {
    setSelections({});
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {}
  }, []);

  return (
    <VotingContext.Provider
      value={{
        loading,
        settings,
        collaborators,
        activeVoter,
        selections,
        setActiveVoter,
        setSelection,
        clearSelections,
        refreshBootstrap,
      }}
    >
      {children}
    </VotingContext.Provider>
  );
}

export function useVoting() {
  const ctx = useContext(VotingContext);
  if (!ctx) {
    throw new Error("useVoting must be used inside VotingProvider");
  }
  return ctx;
}

