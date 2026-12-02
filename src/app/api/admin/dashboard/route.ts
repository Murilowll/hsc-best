import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifyAdminToken } from "@/lib/crypto";
import {
  getFirebaseStatus,
  getSettings,
  listAnonymousVotes,
  listCollaborators,
} from "@/lib/db";
import { CATEGORIES } from "@/lib/constants";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get("hsc_admin_session")?.value;
  if (!verifyAdminToken(token)) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  const [settings, collaborators, votes] = await Promise.all([
    getSettings(),
    listCollaborators(),
    listAnonymousVotes(),
  ]);

  const eligibleCandidates = collaborators.filter(
    (c) => !c.isDirectorOrPartner
  );

  const rankings = CATEGORIES.map((cat) => {
    const catVotes = votes.filter((v) => v.categorySlug === cat.slug);
    const totalCategoryVotes = catVotes.length;

    const counts: Record<string, number> = {};
    for (const v of catVotes) {
      counts[v.candidateId] = (counts[v.candidateId] || 0) + 1;
    }

    const rawList = eligibleCandidates
      .map((cand) => {
        const voteCount = counts[cand.id] || 0;
        const percentage =
          totalCategoryVotes > 0
            ? Math.round((voteCount / totalCategoryVotes) * 1000) / 10
            : 0;
        return {
          candidateId: cand.id,
          name: cand.name,
          department: cand.department || "",
          votes: voteCount,
          percentage,
        };
      })
      .sort((a, b) => {
        if (b.votes !== a.votes) return b.votes - a.votes;
        return a.name.localeCompare(b.name, "pt-BR");
      });

    // Compute dense rank for candidates with > 0 votes (Top 3 finalists rule)
    let currentRank = 0;
    let lastVotes = -1;
    const results = rawList.map((item, idx) => {
      if (item.votes === 0) {
        return {
          ...item,
          rank: null as number | null,
          isFinalist: false,
          isLeader: false,
        };
      }
      if (item.votes !== lastVotes) {
        currentRank += 1;
        lastVotes = item.votes;
      }
      // Top 3 finalists: first 3 positions (or tied within top 3 ranks)
      const isFinalist = idx < 3 || currentRank <= 3;
      const isLeader = currentRank === 1;
      return {
        ...item,
        rank: currentRank,
        isFinalist,
        isLeader,
      };
    });

    return {
      category: cat,
      totalVotes: totalCategoryVotes,
      results,
    };
  });

  const votedCount = collaborators.filter((c) => c.hasVoted).length;

  const fbStatus = getFirebaseStatus();

  return NextResponse.json({
    authenticated: true,
    storageMode: fbStatus.mode,
    firebaseWarning: fbStatus.warning,
    settings: {
      companyName: settings.companyName,
      editionYear: settings.editionYear,
      votingOpen: settings.votingOpen,
      allowedEmailDomain: settings.allowedEmailDomain,
      logoDataUrl: settings.logoDataUrl,
      hasCustomPassword: Boolean(settings.adminPasswordHash),
    },
    stats: {
      totalCollaborators: collaborators.length,
      totalCandidates: eligibleCandidates.length,
      votedCount,
      pendingCount: collaborators.length - votedCount,
      turnoutPercentage:
        collaborators.length > 0
          ? Math.round((votedCount / collaborators.length) * 1000) / 10
          : 0,
      totalBallotsCast: Math.floor(votes.length / CATEGORIES.length),
    },
    collaborators,
    rankings,
  });
}
