import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getSettings,
  isCredentialAlreadyUsed,
  listCollaborators,
} from "@/lib/db";
import { verifyVoterToken } from "@/lib/crypto";

export async function GET() {
  const [settings, collaborators, cookieStore] = await Promise.all([
    getSettings(),
    listCollaborators(),
    cookies(),
  ]);

  const rawVoterToken = cookieStore.get("hsc_voter_session")?.value;
  const voterPayload = verifyVoterToken(rawVoterToken);

  let activeVoter: { id: string; name: string } | null = null;
  if (voterPayload) {
    const found = collaborators.find((c) => c.id === voterPayload.voterId);
    if (found && !found.hasVoted) {
      activeVoter = { id: found.id, name: found.name };
    } else if (!found && voterPayload.voterId.startsWith("sso-")) {
      const used = await isCredentialAlreadyUsed(voterPayload.credentialHash);
      if (!used) {
        activeVoter = {
          id: voterPayload.voterId,
          name: voterPayload.voterName,
        };
      }
    }
  }

  return NextResponse.json({
    settings: {
      companyName: settings.companyName,
      editionYear: settings.editionYear,
      votingOpen: settings.votingOpen,
      allowedEmailDomain: settings.allowedEmailDomain,
      logoDataUrl: settings.logoDataUrl,
    },
    collaborators: collaborators.map((c) => ({
      id: c.id,
      name: c.name,
      department: c.department || "",
      isDirectorOrPartner: c.isDirectorOrPartner,
      hasVoted: c.hasVoted,
      hasRegisteredCpf: Boolean(c.expectedCpf),
      hasRegisteredEmail: Boolean(c.expectedEmail),
    })),
    activeVoter,
  });
}
