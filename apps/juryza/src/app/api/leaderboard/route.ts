import type { NextRequest } from "next/server";

import { db, user as userTable } from "@/lib/db";
import { handle } from "@/lib/server/http";

/**
 * GET /api/leaderboard — Centralized platform leaderboard.
 * Returns ranked participants based on points, awards, and prize pools.
 */
export const GET = handle(async (_req: NextRequest) => {
  // Query all users from the database
  const dbUsers = await db
    .select({
      id: userTable.id,
      name: userTable.name,
      email: userTable.email,
      username: userTable.username,
      image: userTable.image,
      githubUrl: userTable.githubUrl,
      headline: userTable.headline,
      bio: userTable.bio,
      skills: userTable.skills,
      points: userTable.points,
      prizeUsd: userTable.prizeUsd,
      awardsCount: userTable.awardsCount,
    })
    .from(userTable)
    .orderBy(userTable.points, userTable.awardsCount);

  // Rank by points desc, then awards desc.
  const ranked = [...dbUsers].sort(
    (a, b) =>
      (b.points ?? 0) - (a.points ?? 0) ||
      (b.awardsCount ?? 0) - (a.awardsCount ?? 0) ||
      (b.prizeUsd ?? 0) - (a.prizeUsd ?? 0)
  );

  const leaderboard = ranked.map((u, idx) => {
    const username = u.username || u.email.split("@")[0] || "builder";
    return {
      personId: u.id,
      name: u.name,
      username,
      email: u.email,
      image:
        u.image || `https://api.dicebear.com/7.x/identicon/svg?seed=${username}`,
      githubUrl: u.githubUrl ?? null,
      points: u.points ?? 0,
      prizeUsd: u.prizeUsd ?? 0,
      awardsCount: u.awardsCount ?? 0,
      eventsCount: 0,
      headline: u.headline || "Juryza Builder",
      bio: u.bio || "",
      skills: u.skills || [],
      rank: idx + 1,
    };
  });

  return {
    totals: {
      people: leaderboard.length,
    },
    events: [],
    leaderboard,
  };
});
