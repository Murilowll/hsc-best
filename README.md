# Melhores do Ano HSC

Aplicação web de votação interna **100% anônima**, em múltiplas páginas, com identidade **Azul, Preto e Dourado** (`Maven Pro` + `Open Sans`), pronta para deploy na **Vercel + Firebase (Firestore)**.

## Funcionalidades

- **Fluxo de Votação Multi-Páginas**:
  - `/` — Boas-vindas, regras oficiais, Search Select com os 26 colaboradores da HSC e validação antifraude via **CPF** ou **E-mail Corporativo**.
  - `/votar/destaque-do-ano` — Etapa 1: Destaque do Ano.
  - `/votar/inovacao-do-ano` — Etapa 2: Inovação do Ano.
  - `/votar/espirito-de-equipe` — Etapa 3: Espírito de Equipe.
  - `/votar/dna-hsc` — Etapa 4: DNA HSC.
  - `/votar/revisao` — Conferência e confirmação definitiva.
  - `/votar/confirmado` — Comprovante comemorativo de participação.
- **Sigilo Absoluto no Banco**:
  - A coleção de participação (`hsc_collaborators`) guarda apenas `hasVoted: true` e a data (`YYYY-MM-DD`).
  - A coleção de votos (`hsc_votes`) armazena somente `{ id, categorySlug, candidateId }` com UUID aleatório, **sem vínculo** com o colaborador, CPF, e-mail ou horário exato.
- **Painel Administrativo (`/admin`)**:
  - Ranking em tempo real das 4 categorias com destaque automático dos **Top 3 Finalistas** e **1º Lugar**, Modo Suspense e exportação em CSV.
  - Acompanhamento de quem já votou e cópia rápida da lista de pendentes.
  - Gestão de colaboradores, marcação de **Diretores/Sócios** (votam mas não aparecem como candidatos) e trava opcional de CPF/e-mail por pessoa.
  - Upload direto do **Logo da HSC** pelo navegador (ou adicionando `public/logo.png`).

## Rodando Localmente

```bash
npm install
npm run dev
```

Acesse `http://localhost:3000` (e `http://localhost:3000/admin` com a senha padrão `hsc2026`).
Sem variáveis do Firebase configuradas, o sistema utiliza automaticamente o banco local em `.data/hsc-voting-db.json` para testes rápidos.

## Deploy na Vercel + Firebase

1. No [Firebase Console](https://console.firebase.google.com/), crie um projeto e ative o **Cloud Firestore** (modo de produção, aplicando as regras de `firestore.rules`).
2. Em *Project Settings > General > Your apps*, crie um **Web App** (`</>`) e copie os dados do `firebaseConfig`.
3. Suba este repositório para o GitHub e importe na **Vercel**.
4. Nas **Environment Variables** da Vercel, preencha as variáveis listadas em `.env.example` (`FIREBASE_API_KEY`, `FIREBASE_PROJECT_ID`, `ADMIN_PASSWORD`, `APP_SECRET`, etc.) e clique em **Deploy**.
