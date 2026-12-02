import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import {
  CATEGORIES,
  INITIAL_COLLABORATOR_NAMES,
  slugifyName,
} from "./constants";

export interface CollaboratorRecord {
  id: string;
  name: string;
  isDirectorOrPartner: boolean;
  department?: string;
  expectedCpf?: string; // optional 11 digits
  expectedEmail?: string; // optional lowercase email
  hasVoted: boolean;
  votedDay?: string; // YYYY-MM-DD only, preserving timing anonymity
}

export interface AnonymousVoteRecord {
  id: string;
  categorySlug: string;
  candidateId: string;
}

export interface AppSettings {
  companyName: string;
  editionYear: string;
  votingOpen: boolean;
  allowedEmailDomain: string;
  logoDataUrl: string;
  adminPasswordHash?: string;
}

interface LocalDatabaseSchema {
  seeded: boolean;
  settings: AppSettings;
  collaborators: Record<string, CollaboratorRecord>;
  usedCredentials: Record<string, { hash: string; usedDay: string }>;
  votes: AnonymousVoteRecord[];
}

const DEFAULT_SETTINGS: AppSettings = {
  companyName: "HSC",
  editionYear: "2026",
  votingOpen: true,
  allowedEmailDomain: "",
  logoDataUrl: "",
};

function getRtdbBaseUrl(): string | null {
  const explicitUrl =
    process.env.FIREBASE_DATABASE_URL ||
    process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL;
  if (explicitUrl) {
    return explicitUrl.replace(/\/+$/, "");
  }

  const projectId =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (projectId) {
    return `https://${projectId}-default-rtdb.firebaseio.com`;
  }

  return null;
}

export function isFirebaseConfigured(): boolean {
  return getRtdbBaseUrl() !== null;
}

let lastFirebaseWarning: string | null = null;

export function getFirebaseStatus(): {
  mode: "firebase" | "firebase_pending_db" | "local";
  projectId: string | null;
  warning: string | null;
} {
  const rtdbUrl = getRtdbBaseUrl();
  const projectId =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    null;

  if (!rtdbUrl) {
    return { mode: "local", projectId: null, warning: null };
  }
  if (lastFirebaseWarning) {
    return {
      mode: "firebase_pending_db",
      projectId,
      warning: lastFirebaseWarning,
    };
  }
  return { mode: "firebase", projectId, warning: null };
}

async function rtdbFetch<T>(
  subPath: string,
  options?: RequestInit
): Promise<T> {
  const baseUrl = getRtdbBaseUrl();
  if (!baseUrl) {
    throw new Error("NO_FIREBASE_URL");
  }
  const namespace = (
    process.env.FIREBASE_DB_NAMESPACE || "hsc_vault_9f4c8e2a"
  ).replace(/^\/+|\/+$/g, "");
  const cleanPath = subPath.replace(/^\/+/, "");
  const fullPath = cleanPath ? `${namespace}/${cleanPath}` : namespace;
  const url = `${baseUrl}/${fullPath}.json`;

  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    if (res.status === 401 || res.status === 403) {
      throw new Error("PERMISSION_DENIED");
    }
    if (res.status === 404) {
      throw new Error("NOT_FOUND");
    }
    throw new Error(`RTDB_${res.status}: ${errText}`);
  }

  return (await res.json()) as T;
}

function recordFirebaseError(err: unknown) {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes("PERMISSION_DENIED")) {
    lastFirebaseWarning =
      'As regras do Realtime Database estão com ".read": false / ".write": false. Altere para true na aba Regras do Firebase e clique em Publicar.';
  } else if (msg.includes("NOT_FOUND")) {
    lastFirebaseWarning =
      "Banco Realtime Database não encontrado no projeto Firebase.";
  } else {
    lastFirebaseWarning = `Conexão Firebase pendente (${msg}). Usando armazenamento local temporário.`;
  }
}

// Local file fallback
const LOCAL_DB_PATH = path.join(process.cwd(), ".data", "hsc-voting-db.json");

function buildInitialCollaborators(): Record<string, CollaboratorRecord> {
  const map: Record<string, CollaboratorRecord> = {};
  for (const rawName of INITIAL_COLLABORATOR_NAMES) {
    const cleanName = rawName.trim().toUpperCase();
    const id = slugifyName(cleanName);
    map[id] = {
      id,
      name: cleanName,
      isDirectorOrPartner: false,
      hasVoted: false,
    };
  }
  return map;
}

async function readLocalDb(): Promise<LocalDatabaseSchema> {
  try {
    const content = await fs.readFile(LOCAL_DB_PATH, "utf-8");
    const parsed = JSON.parse(content) as LocalDatabaseSchema;
    if (!parsed.seeded) {
      parsed.collaborators = buildInitialCollaborators();
      parsed.seeded = true;
      await writeLocalDb(parsed);
    }
    return parsed;
  } catch {
    const initial: LocalDatabaseSchema = {
      seeded: true,
      settings: { ...DEFAULT_SETTINGS },
      collaborators: buildInitialCollaborators(),
      usedCredentials: {},
      votes: [],
    };
    try {
      await writeLocalDb(initial);
    } catch {
      // ignore on read-only fs
    }
    return initial;
  }
}

async function writeLocalDb(data: LocalDatabaseSchema): Promise<void> {
  const dir = path.dirname(LOCAL_DB_PATH);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(LOCAL_DB_PATH, JSON.stringify(data, null, 2), "utf-8");
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

async function ensureRtdbReady(): Promise<boolean> {
  if (!getRtdbBaseUrl()) return false;
  try {
    const existingSettings = await rtdbFetch<AppSettings | null>(
      "hsc_settings/app"
    );
    lastFirebaseWarning = null;

    if (!existingSettings) {
      const initialCollabs = buildInitialCollaborators();
      await rtdbFetch("", {
        method: "PATCH",
        body: JSON.stringify({
          "hsc_settings/app": {
            ...DEFAULT_SETTINGS,
            seededAt: new Date().toISOString(),
          },
          hsc_collaborators: initialCollabs,
        }),
      });
    }
    return true;
  } catch (err) {
    recordFirebaseError(err);
    return false;
  }
}

export async function getSettings(): Promise<AppSettings> {
  if (await ensureRtdbReady()) {
    const data = await rtdbFetch<Partial<AppSettings> | null>(
      "hsc_settings/app"
    );
    return { ...DEFAULT_SETTINGS, ...(data || {}) };
  }

  const local = await readLocalDb();
  return { ...DEFAULT_SETTINGS, ...local.settings };
}

export async function updateSettings(
  patch: Partial<AppSettings>
): Promise<AppSettings> {
  const current = await getSettings();
  const updated: AppSettings = { ...current, ...patch };

  if (await ensureRtdbReady()) {
    await rtdbFetch("hsc_settings/app", {
      method: "PUT",
      body: JSON.stringify(updated),
    });
    return updated;
  }

  const local = await readLocalDb();
  local.settings = updated;
  await writeLocalDb(local);
  return updated;
}

export async function listCollaborators(): Promise<CollaboratorRecord[]> {
  if (await ensureRtdbReady()) {
    const map = await rtdbFetch<Record<string, CollaboratorRecord> | null>(
      "hsc_collaborators"
    );
    const list = Object.values(map || {});
    return list.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }

  const local = await readLocalDb();
  return Object.values(local.collaborators).sort((a, b) =>
    a.name.localeCompare(b.name, "pt-BR")
  );
}

export async function getCollaboratorById(
  id: string
): Promise<CollaboratorRecord | null> {
  if (await ensureRtdbReady()) {
    const item = await rtdbFetch<CollaboratorRecord | null>(
      `hsc_collaborators/${id}`
    );
    return item || null;
  }

  const local = await readLocalDb();
  return local.collaborators[id] || null;
}

export async function upsertCollaborator(
  record: CollaboratorRecord
): Promise<CollaboratorRecord> {
  const clean: CollaboratorRecord = {
    id: record.id,
    name: record.name.trim().toUpperCase(),
    isDirectorOrPartner: Boolean(record.isDirectorOrPartner),
    hasVoted: Boolean(record.hasVoted),
    ...(record.department ? { department: record.department.trim() } : {}),
    ...(record.expectedCpf ? { expectedCpf: record.expectedCpf } : {}),
    ...(record.expectedEmail ? { expectedEmail: record.expectedEmail } : {}),
    ...(record.votedDay ? { votedDay: record.votedDay } : {}),
  };

  if (await ensureRtdbReady()) {
    await rtdbFetch(`hsc_collaborators/${clean.id}`, {
      method: "PUT",
      body: JSON.stringify(clean),
    });
    return clean;
  }

  const local = await readLocalDb();
  local.collaborators[clean.id] = clean;
  await writeLocalDb(local);
  return clean;
}

export async function deleteCollaborator(id: string): Promise<void> {
  if (await ensureRtdbReady()) {
    await rtdbFetch(`hsc_collaborators/${id}`, { method: "DELETE" });
    return;
  }

  const local = await readLocalDb();
  delete local.collaborators[id];
  await writeLocalDb(local);
}

export async function isCredentialAlreadyUsed(
  credentialHash: string
): Promise<boolean> {
  if (await ensureRtdbReady()) {
    const existing = await rtdbFetch<{ hash: string } | null>(
      `hsc_used_credentials/${credentialHash}`
    );
    return Boolean(existing);
  }

  const local = await readLocalDb();
  return Boolean(local.usedCredentials[credentialHash]);
}

export interface SubmitVotesInput {
  voterId: string;
  credentialHash: string;
  selections: Record<string, string>;
}

export async function submitAnonymousBallot(
  input: SubmitVotesInput
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { voterId, credentialHash, selections } = input;

  for (const cat of CATEGORIES) {
    const candidateId = selections[cat.slug];
    if (!candidateId) {
      return {
        ok: false,
        error: `Selecione um candidato para a categoria "${cat.title}".`,
      };
    }
    if (candidateId === voterId) {
      return {
        ok: false,
        error: "Não é permitido votar em si mesmo em nenhuma categoria.",
      };
    }
  }

  const today = new Date().toISOString().slice(0, 10);

  if (await ensureRtdbReady()) {
    const [settings, collaboratorsMap, existingCred] = await Promise.all([
      rtdbFetch<AppSettings | null>("hsc_settings/app"),
      rtdbFetch<Record<string, CollaboratorRecord> | null>("hsc_collaborators"),
      rtdbFetch<{ hash: string } | null>(
        `hsc_used_credentials/${credentialHash}`
      ),
    ]);

    if (settings && settings.votingOpen === false) {
      return { ok: false, error: "A votação está encerrada no momento." };
    }

    const collabs = collaboratorsMap || {};
    const voter = collabs[voterId];
    const isExternalSsoVoter = !voter && voterId.startsWith("sso-");

    if (!voter && !isExternalSsoVoter) {
      return {
        ok: false,
        error: "Colaborador não encontrado na lista oficial.",
      };
    }
    if (voter?.hasVoted) {
      return {
        ok: false,
        error: "Você já registrou seus votos nesta edição.",
      };
    }
    if (existingCred) {
      return {
        ok: false,
        error: "Esta conta corporativa já foi utilizada para votar.",
      };
    }

    for (const cat of CATEGORIES) {
      const cand = collabs[selections[cat.slug]];
      if (!cand) {
        return {
          ok: false,
          error: "Um dos candidatos selecionados não é válido.",
        };
      }
      if (cand.isDirectorOrPartner) {
        return {
          ok: false,
          error: "Diretores e sócios não participam como candidatos.",
        };
      }
    }

    // Atomic multi-path PATCH: marks participation (date only) + 4 unlinked UUID votes
    const multiPathPatch: Record<string, unknown> = {
      [`hsc_used_credentials/${credentialHash}`]: {
        hash: credentialHash,
        usedDay: today,
      },
    };
    if (voter) {
      multiPathPatch[`hsc_collaborators/${voterId}/hasVoted`] = true;
      multiPathPatch[`hsc_collaborators/${voterId}/votedDay`] = today;
    }

    for (const cat of CATEGORIES) {
      const voteId = crypto.randomUUID();
      multiPathPatch[`hsc_votes/${voteId}`] = {
        id: voteId,
        categorySlug: cat.slug,
        candidateId: selections[cat.slug],
      };
    }

    await rtdbFetch("", {
      method: "PATCH",
      body: JSON.stringify(multiPathPatch),
    });

    return { ok: true };
  }

  // On Vercel/serverless, local filesystem is read-only — Firebase MUST be configured
  if (process.env.VERCEL) {
    return {
      ok: false,
      error:
        "Banco de dados Firebase não configurado nas variáveis de ambiente da Vercel (FIREBASE_DATABASE_URL / FIREBASE_DB_NAMESPACE).",
    };
  }

  // Local contingency write (dev only)
  const local = await readLocalDb();
  if (local.settings.votingOpen === false) {
    return { ok: false, error: "A votação está encerrada no momento." };
  }

  const voter = local.collaborators[voterId];
  const isExternalSsoVoter = !voter && voterId.startsWith("sso-");
  if (!voter && !isExternalSsoVoter) {
    return { ok: false, error: "Colaborador não encontrado na lista oficial." };
  }
  if (voter?.hasVoted) {
    return { ok: false, error: "Você já registrou seus votos nesta edição." };
  }
  if (local.usedCredentials[credentialHash]) {
    return {
      ok: false,
      error: "Esta conta corporativa já foi utilizada para votar.",
    };
  }

  for (const cat of CATEGORIES) {
    const cand = local.collaborators[selections[cat.slug]];
    if (!cand) {
      return {
        ok: false,
        error: "Um dos candidatos selecionados não é válido.",
      };
    }
    if (cand.isDirectorOrPartner) {
      return {
        ok: false,
        error: "Diretores e sócios não participam como candidatos.",
      };
    }
  }

  if (voter) {
    voter.hasVoted = true;
    voter.votedDay = today;
  }
  local.usedCredentials[credentialHash] = {
    hash: credentialHash,
    usedDay: today,
  };

  for (const cat of CATEGORIES) {
    local.votes.push({
      id: crypto.randomUUID(),
      categorySlug: cat.slug,
      candidateId: selections[cat.slug],
    });
  }

  local.votes = shuffleArray(local.votes);
  await writeLocalDb(local);
  return { ok: true };
}

export async function listAnonymousVotes(): Promise<AnonymousVoteRecord[]> {
  if (await ensureRtdbReady()) {
    const votesMap = await rtdbFetch<Record<string, AnonymousVoteRecord> | null>(
      "hsc_votes"
    );
    return Object.values(votesMap || {});
  }

  const local = await readLocalDb();
  return local.votes;
}

export async function resetAllVotesKeepCollaborators(): Promise<void> {
  if (await ensureRtdbReady()) {
    const collabsMap =
      (await rtdbFetch<Record<string, CollaboratorRecord> | null>(
        "hsc_collaborators"
      )) || {};

    const resetCollabs: Record<string, CollaboratorRecord> = {};
    for (const [id, collab] of Object.entries(collabsMap)) {
      const copy: CollaboratorRecord = {
        ...collab,
        hasVoted: false,
      };
      delete copy.votedDay;
      resetCollabs[id] = copy;
    }

    await rtdbFetch("", {
      method: "PATCH",
      body: JSON.stringify({
        hsc_votes: null,
        hsc_used_credentials: null,
        hsc_collaborators: resetCollabs,
      }),
    });
    return;
  }

  const local = await readLocalDb();
  local.votes = [];
  local.usedCredentials = {};
  for (const collab of Object.values(local.collaborators)) {
    collab.hasVoted = false;
    delete collab.votedDay;
  }
  await writeLocalDb(local);
}
