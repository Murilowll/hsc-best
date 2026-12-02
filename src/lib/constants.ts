export interface CategoryInfo {
  slug: string;
  order: number;
  title: string;
  shortTitle: string;
  description: string;
  promptHint: string;
  iconName: "Trophy" | "Lightbulb" | "Users" | "Gem";
}

export const CATEGORIES: CategoryInfo[] = [
  {
    slug: "destaque-do-ano",
    order: 1,
    title: "Destaque do Ano",
    shortTitle: "Destaque",
    description:
      "A pessoa que se destacou pelo comprometimento, excelência nas entregas, dedicação e contribuição para os resultados da HSC.",
    promptHint:
      "Quem entregou excelência consistente e fez a diferença nos resultados da HSC este ano?",
    iconName: "Trophy",
  },
  {
    slug: "inovacao-do-ano",
    order: 2,
    title: "Inovação do Ano",
    shortTitle: "Inovação",
    description:
      "A pessoa que trouxe novas ideias, soluções criativas, melhorias nos processos e que não se acomodou diante dos desafios.",
    promptHint:
      "Quem trouxe ideias novas, soluções criativas e melhorias reais para nossos processos?",
    iconName: "Lightbulb",
  },
  {
    slug: "espirito-de-equipe",
    order: 3,
    title: "Espírito de Equipe",
    shortTitle: "Equipe",
    description:
      "A pessoa que está sempre disposta a ajudar, compartilha conhecimento e contribui para o crescimento dos colegas, independentemente da área.",
    promptHint:
      "Quem está sempre disposto(a) a ajudar, compartilhar conhecimento e fortalecer o time?",
    iconName: "Users",
  },
  {
    slug: "dna-hsc",
    order: 4,
    title: "DNA HSC",
    shortTitle: "DNA HSC",
    description:
      "A pessoa que melhor representa a cultura, os valores e o propósito da empresa, inspirando os demais por suas atitudes e postura no dia a dia.",
    promptHint:
      "Quem mais inspira no dia a dia e representa os valores, a cultura e o propósito da HSC?",
    iconName: "Gem",
  },
];

export const VOTING_RULES = [
  "Votação 100% anônima entre todos os colaboradores.",
  "Um voto por pessoa em cada uma das 4 categorias.",
  "Não é permitido votar em si mesmo.",
  "Diretores e sócios não participam como candidatos.",
  "Os três mais votados de cada categoria serão os finalistas.",
  "Os vencedores serão revelados durante a festa de final de ano.",
];

export const INITIAL_COLLABORATOR_NAMES = [
  "ALISSON",
  "AMANDA",
  "DOUGLAS",
  "ERIC",
  "FABIOLA",
  "FELIPE",
  "FERNANDO LUNA",
  "GABRIEL",
  "JUNIOR",
  "LISIANE",
  "LUANE",
  "LUCAS",
  "LUIZ DREYER",
  "LUIZ ELIESER",
  "LUIZ HENRIQUE",
  "MARCELO",
  "MARINA",
  "MURILO",
  "RAFAELLA",
  "ROBERTO CHU",
  "RODRIGO KLEIN",
  "ROMULO",
  "SABRINE",
  "THALIS",
  "VANESSA",
  "VINICIUS",
];

export function slugifyName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

