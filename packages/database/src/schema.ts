/**
 * Drizzle schema for Hackove — the whole persistence model in one file.
 *
 * Two families of tables live here:
 *
 * 1. **Better Auth tables** (`users`, `sessions`, `accounts`, `verifications`) —
 *    owned by Better Auth's Drizzle adapter (with `generateId: "serial"`).
 *    `users` carries the platform role (admin plugin) plus public profile fields.
 * 2. **Domain tables** — events and everything scoped to one: tracks, prizes,
 *    rubric, registrations, teams, projects, judges, assignments, scores,
 *    pairwise comparisons, community votes, comments, announcements, audit.
 *
 * Every primary key is an auto-incrementing numeric `serial` column named
 * `<entity>_id` (with `CHECK` constraints enforcing positive IDs and valid
 * domain ranges/enums).
 * Rich text (event overview, rules, project write-ups) is stored as the
 * editor's ProseMirror JSON and rendered through a fixed node schema, so user
 * content never reaches the page as raw HTML.
 */

import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  serial,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

/** A ProseMirror/Tiptap document. Opaque to the database. */
export type RichDoc = { type: "doc"; content?: unknown[] };

const createdAt = () =>
  timestamp("created_at")
    .$defaultFn(() => new Date())
    .notNull();

/* ------------------------------------------------------------------ */
/* Better Auth core tables                                            */
/* ------------------------------------------------------------------ */

export const user = pgTable(
  "users",
  {
    id: serial("user_id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique("uq_users_email"),
    emailVerified: boolean("email_verified")
      .$defaultFn(() => false)
      .notNull(),
    image: text("image"),
    // Platform role: participant | judge | organizer | admin. A visitor is an
    // unauthenticated request. Enforced in the backend on every route.
    role: text("role").default("participant").notNull(),
    banned: boolean("banned").default(false),
    banReason: text("ban_reason"),
    banExpires: timestamp("ban_expires"),
    // Public profile. `username` is the stable handle used in profile URLs and
    // in API selectors such as `/api/judge/scores?judge=<username>`.
    username: text("username").unique("uq_users_username"),
    headline: text("headline"),
    bio: text("bio"),
    location: text("location"),
    websiteUrl: text("website_url"),
    githubUrl: text("github_url"),
    skills: jsonb("skills").$type<string[]>().default([]).notNull(),
    lookingForTeam: boolean("looking_for_team").default(false).notNull(),
    points: integer("points").default(0).notNull(),
    prizeUsd: integer("prize_usd").default(0).notNull(),
    awardsCount: integer("awards_count").default(0).notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at")
      .$defaultFn(() => new Date())
      .notNull(),
  },
  () => [
    check("chk_users_id_pos", sql`user_id > 0`),
    check("chk_users_role", sql`role IN ('participant', 'judge', 'organizer', 'admin')`),
    check("chk_users_points_nonneg", sql`points >= 0`),
    check("chk_users_prize_usd_nonneg", sql`prize_usd >= 0`),
    check("chk_users_awards_count_nonneg", sql`awards_count >= 0`),
  ]
);

export const session = pgTable(
  "sessions",
  {
    id: serial("session_id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique("uq_sessions_token"),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: integer("user_id").notNull(),
    impersonatedBy: text("impersonated_by"),
  },
  (t) => [
    check("chk_sessions_id_pos", sql`session_id > 0`),
    foreignKey({
      name: "fk_sessions_user_id",
      columns: [t.userId],
      foreignColumns: [user.id],
    }).onDelete("cascade"),
  ]
);

export const account = pgTable(
  "accounts",
  {
    id: serial("auth_account_id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: integer("user_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at").notNull(),
  },
  (t) => [
    check("chk_accounts_id_pos", sql`auth_account_id > 0`),
    foreignKey({
      name: "fk_accounts_user_id",
      columns: [t.userId],
      foreignColumns: [user.id],
    }).onDelete("cascade"),
  ]
);

export const verification = pgTable(
  "verifications",
  {
    id: serial("verification_id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").$defaultFn(() => new Date()),
    updatedAt: timestamp("updated_at").$defaultFn(() => new Date()),
  },
  () => [check("chk_verifications_id_pos", sql`verification_id > 0`)]
);

/**
 * Personal API tokens. `Authorization: Bearer <token>` resolves to the owning
 * user and their role. The acceptance checker uses seeded tokens; any user can
 * mint their own from Settings → API tokens. Only a SHA-256 hash is stored.
 */
export const apiToken = pgTable(
  "api_tokens",
  {
    id: serial("api_token_id").primaryKey(),
    tokenHash: text("token_hash").notNull().unique("uq_api_tokens_token_hash"),
    // First characters of the token, shown in the UI so a user can tell tokens apart.
    prefix: text("prefix").notNull(),
    userId: integer("user_id").notNull(),
    label: text("label"),
    createdAt: createdAt(),
    lastUsedAt: timestamp("last_used_at"),
  },
  (t) => [
    check("chk_api_tokens_id_pos", sql`api_token_id > 0`),
    foreignKey({
      name: "fk_api_tokens_user_id",
      columns: [t.userId],
      foreignColumns: [user.id],
    }).onDelete("cascade"),
  ]
);

/* ------------------------------------------------------------------ */
/* Events                                                             */
/* ------------------------------------------------------------------ */

export const event = pgTable(
  "events",
  {
    id: serial("event_id").primaryKey(),
    slug: text("slug").notNull().unique("uq_events_slug"),
    name: text("name").notNull(),
    tagline: text("tagline"),
    // Plain-text summary (search, cards, embeds) and the rich overview/rules.
    description: text("description"),
    content: jsonb("content").$type<RichDoc>(),
    rules: jsonb("rules").$type<RichDoc>(),
    mode: text("mode").default("online").notNull(), // online | in-person | hybrid
    location: text("location"),
    // Accent hue (0–360) for the event's cover gradient.
    hue: integer("hue").default(250).notNull(),
    // draft events are visible to organizers only; published are public.
    visibility: text("visibility").default("published").notNull(), // draft | published
    // Lifecycle: submissions → judging → community voting → results.
    submissionsOpen: timestamp("submissions_open"),
    submissionsClose: timestamp("submissions_close").notNull(),
    judgingClose: timestamp("judging_close"),
    votingOpen: timestamp("voting_open"),
    votingClose: timestamp("voting_close"),
    resultsPublished: boolean("results_published").default(false).notNull(),
    isFixture: boolean("is_fixture").default(false).notNull(),
    // Team + judging configuration.
    maxTeamSize: integer("max_team_size").default(4).notNull(),
    reviewsPerProject: integer("reviews_per_project").default(3).notNull(),
    // Community voting configuration (T3).
    votingAccess: text("voting_access").default("authenticated").notNull(), // open | email | authenticated
    votingEmailDomains: jsonb("voting_email_domains").$type<string[]>().default([]).notNull(),
    voteBudget: integer("vote_budget").default(16).notNull(),
    // Anti-abuse levers (all default to the pre-existing behaviour):
    //  - votingMode `quadratic` (a counted public vote) or `writeup` (public
    //    input with no live tally; the judging panel decides).
    //  - votingShortlistSize `0` = every submitted project is votable; `N` = only
    //    the top N by judged rank, so a poll runs on finalists alone.
    //  - votingElectorateLockAt: only accounts created on or before this instant
    //    may vote — automates the "member before kickoff" rule.
    votingMode: text("voting_mode").default("quadratic").notNull(), // quadratic | writeup
    votingShortlistSize: integer("voting_shortlist_size").default(0).notNull(),
    votingElectorateLockAt: timestamp("voting_electorate_lock_at"),
    createdBy: integer("created_by"),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at")
      .$defaultFn(() => new Date())
      .notNull(),
  },
  (t) => [
    check("chk_events_id_pos", sql`event_id > 0`),
    check("chk_events_mode", sql`mode IN ('online', 'in-person', 'hybrid')`),
    check("chk_events_visibility", sql`visibility IN ('draft', 'published')`),
    check("chk_events_hue_range", sql`hue >= 0 AND hue <= 360`),
    check("chk_events_max_team_size", sql`max_team_size >= 1 AND max_team_size <= 20`),
    check(
      "chk_events_reviews_per_project",
      sql`reviews_per_project >= 1 AND reviews_per_project <= 10`
    ),
    check("chk_events_voting_access", sql`voting_access IN ('open', 'email', 'authenticated')`),
    check("chk_events_vote_budget", sql`vote_budget >= 1 AND vote_budget <= 400`),
    check("chk_events_voting_mode", sql`voting_mode IN ('quadratic', 'writeup')`),
    check("chk_events_voting_shortlist_size", sql`voting_shortlist_size >= 0`),
    foreignKey({
      name: "fk_events_created_by",
      columns: [t.createdBy],
      foreignColumns: [user.id],
    }).onDelete("set null"),
  ]
);

export const track = pgTable(
  "tracks",
  {
    id: serial("track_id").primaryKey(),
    eventId: integer("event_id").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    position: integer("position").default(0).notNull(),
  },
  (t) => [
    check("chk_tracks_id_pos", sql`track_id > 0`),
    check("chk_tracks_position_nonneg", sql`position >= 0`),
    foreignKey({
      name: "fk_tracks_event_id",
      columns: [t.eventId],
      foreignColumns: [event.id],
    }).onDelete("cascade"),
  ]
);

export const prize = pgTable(
  "prizes",
  {
    id: serial("prize_id").primaryKey(),
    eventId: integer("event_id").notNull(),
    // Awarded by overall judged rank, within one track, or by community vote.
    kind: text("kind").default("overall").notNull(), // overall | track | community
    trackId: integer("track_id"),
    name: text("name").notNull(),
    description: text("description"),
    amount: text("amount"),
    rank: integer("rank").default(1).notNull(),
  },
  (t) => [
    check("chk_prizes_id_pos", sql`prize_id > 0`),
    check("chk_prizes_kind", sql`kind IN ('overall', 'track', 'community')`),
    check("chk_prizes_rank_pos", sql`rank >= 1`),
    foreignKey({
      name: "fk_prizes_event_id",
      columns: [t.eventId],
      foreignColumns: [event.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_prizes_track_id",
      columns: [t.trackId],
      foreignColumns: [track.id],
    }).onDelete("set null"),
  ]
);

/**
 * Organizer-configurable, weighted scoring criteria (T2). Weights are relative;
 * they are normalized to sum to 1 at compute time (see lib/scoring.ts).
 */
export const rubricCriterion = pgTable(
  "rubric_criteria",
  {
    id: serial("rubric_criterion_id").primaryKey(),
    eventId: integer("event_id").notNull(),
    key: text("key").notNull(),
    label: text("label").notNull(),
    description: text("description"),
    weight: real("weight").default(1).notNull(),
    position: integer("position").default(0).notNull(),
  },
  (t) => [
    check("chk_rubric_criteria_id_pos", sql`rubric_criterion_id > 0`),
    check("chk_rubric_criteria_weight_pos", sql`weight > 0`),
    check("chk_rubric_criteria_position_nonneg", sql`position >= 0`),
    foreignKey({
      name: "fk_rubric_criteria_event_id",
      columns: [t.eventId],
      foreignColumns: [event.id],
    }).onDelete("cascade"),
  ]
);

/** A participant's registration for an event. Creating or joining a team registers you. */
export const registration = pgTable(
  "registrations",
  {
    eventId: integer("event_id").notNull(),
    userId: integer("user_id").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ name: "pk_registrations", columns: [t.eventId, t.userId] }),
    check("chk_registrations_event_id_pos", sql`event_id > 0`),
    check("chk_registrations_user_id_pos", sql`user_id > 0`),
    foreignKey({
      name: "fk_registrations_event_id",
      columns: [t.eventId],
      foreignColumns: [event.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_registrations_user_id",
      columns: [t.userId],
      foreignColumns: [user.id],
    }).onDelete("cascade"),
  ]
);

export const announcement = pgTable(
  "announcements",
  {
    id: serial("announcement_id").primaryKey(),
    eventId: integer("event_id").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    pinned: boolean("pinned").default(false).notNull(),
    authorId: integer("author_id"),
    createdAt: createdAt(),
  },
  (t) => [
    check("chk_announcements_id_pos", sql`announcement_id > 0`),
    foreignKey({
      name: "fk_announcements_event_id",
      columns: [t.eventId],
      foreignColumns: [event.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_announcements_author_id",
      columns: [t.authorId],
      foreignColumns: [user.id],
    }).onDelete("set null"),
  ]
);

/* ------------------------------------------------------------------ */
/* Teams and projects                                                 */
/* ------------------------------------------------------------------ */

export const team = pgTable(
  "teams",
  {
    id: serial("team_id").primaryKey(),
    eventId: integer("event_id").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    lookingForMembers: boolean("looking_for_members").default(false).notNull(),
    // Whoever holds the invite link can join (up to the event's max team size).
    inviteToken: text("invite_token").notNull().unique("uq_teams_invite_token"),
    createdAt: createdAt(),
  },
  (t) => [
    check("chk_teams_id_pos", sql`team_id > 0`),
    foreignKey({
      name: "fk_teams_event_id",
      columns: [t.eventId],
      foreignColumns: [event.id],
    }).onDelete("cascade"),
  ]
);

export const teamMember = pgTable(
  "team_members",
  {
    teamId: integer("team_id").notNull(),
    userId: integer("user_id").notNull(),
    role: text("role").default("member").notNull(), // owner | member
    joinedAt: timestamp("joined_at")
      .$defaultFn(() => new Date())
      .notNull(),
  },
  (t) => [
    primaryKey({ name: "pk_team_members", columns: [t.teamId, t.userId] }),
    check("chk_team_members_role", sql`role IN ('owner', 'member')`),
    foreignKey({
      name: "fk_team_members_team_id",
      columns: [t.teamId],
      foreignColumns: [team.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_team_members_user_id",
      columns: [t.userId],
      foreignColumns: [user.id],
    }).onDelete("cascade"),
  ]
);

export const project = pgTable(
  "projects",
  {
    id: serial("project_id").primaryKey(),
    eventId: integer("event_id").notNull(),
    teamId: integer("team_id"),
    trackId: integer("track_id"),
    title: text("title").notNull(),
    tagline: text("tagline"),
    // Plain-text rendering of `content`, kept for search, cards and similarity.
    description: text("description"),
    content: jsonb("content").$type<RichDoc>(),
    thumbnailUrl: text("thumbnail_url"),
    videoUrl: text("video_url"),
    repoUrl: text("repo_url"),
    liveUrl: text("live_url"),
    techTags: jsonb("tech_tags").$type<string[]>().default([]).notNull(),
    // draft until submitted; editable until the deadline.
    status: text("status").default("draft").notNull(), // draft | submitted
    submittedAt: timestamp("submitted_at"),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at")
      .$defaultFn(() => new Date())
      .notNull(),
  },
  (t) => [
    check("chk_projects_id_pos", sql`project_id > 0`),
    check("chk_projects_status", sql`status IN ('draft', 'submitted')`),
    index("idx_projects_event_status").on(t.eventId, t.status),
    foreignKey({
      name: "fk_projects_event_id",
      columns: [t.eventId],
      foreignColumns: [event.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_projects_team_id",
      columns: [t.teamId],
      foreignColumns: [team.id],
    }).onDelete("set null"),
    foreignKey({
      name: "fk_projects_track_id",
      columns: [t.trackId],
      foreignColumns: [track.id],
    }).onDelete("set null"),
  ]
);

/* ------------------------------------------------------------------ */
/* Judging                                                            */
/* ------------------------------------------------------------------ */

/** The judging panel of an event. Only panel members can be assigned projects. */
export const eventJudge = pgTable(
  "event_judges",
  {
    eventId: integer("event_id").notNull(),
    userId: integer("user_id").notNull(),
    // Tracks this judge may review; empty = every track.
    trackIds: jsonb("track_ids").$type<number[]>().default([]).notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ name: "pk_event_judges", columns: [t.eventId, t.userId] }),
    check("chk_event_judges_event_id_pos", sql`event_id > 0`),
    check("chk_event_judges_user_id_pos", sql`user_id > 0`),
    foreignKey({
      name: "fk_event_judges_event_id",
      columns: [t.eventId],
      foreignColumns: [event.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_event_judges_user_id",
      columns: [t.userId],
      foreignColumns: [user.id],
    }).onDelete("cascade"),
  ]
);

/** An emailed (here: copy-a-link) invitation to join an event's judging panel. */
export const judgeInvite = pgTable(
  "judge_invites",
  {
    id: serial("judge_invite_id").primaryKey(),
    eventId: integer("event_id").notNull(),
    email: text("email").notNull(),
    token: text("token").notNull().unique("uq_judge_invites_token"),
    trackIds: jsonb("track_ids").$type<number[]>().default([]).notNull(),
    invitedBy: integer("invited_by"),
    acceptedBy: integer("accepted_by"),
    acceptedAt: timestamp("accepted_at"),
    createdAt: createdAt(),
  },
  (t) => [
    check("chk_judge_invites_id_pos", sql`judge_invite_id > 0`),
    foreignKey({
      name: "fk_judge_invites_event_id",
      columns: [t.eventId],
      foreignColumns: [event.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_judge_invites_invited_by",
      columns: [t.invitedBy],
      foreignColumns: [user.id],
    }).onDelete("set null"),
    foreignKey({
      name: "fk_judge_invites_accepted_by",
      columns: [t.acceptedBy],
      foreignColumns: [user.id],
    }).onDelete("set null"),
  ]
);

/** Judge ↔ project assignment. A judge only ever sees projects assigned to them. */
export const assignment = pgTable(
  "assignments",
  {
    id: serial("assignment_id").primaryKey(),
    eventId: integer("event_id").notNull(),
    judgeId: integer("judge_id").notNull(),
    projectId: integer("project_id").notNull(),
    batch: integer("batch").default(1).notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    check("chk_assignments_id_pos", sql`assignment_id > 0`),
    check("chk_assignments_batch_pos", sql`batch >= 1`),
    unique("uq_assignments_judge_project").on(t.judgeId, t.projectId),
    index("idx_assignments_event_id").on(t.eventId),
    foreignKey({
      name: "fk_assignments_event_id",
      columns: [t.eventId],
      foreignColumns: [event.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_assignments_judge_id",
      columns: [t.judgeId],
      foreignColumns: [user.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_assignments_project_id",
      columns: [t.projectId],
      foreignColumns: [project.id],
    }).onDelete("cascade"),
  ]
);

/**
 * A judge's score for one project: per-criterion 1–5 marks keyed by criterion
 * key. The weighted aggregate and normalized value are computed on read so
 * re-weighting the rubric never leaves stale numbers behind.
 */
export const score = pgTable(
  "scores",
  {
    id: serial("score_id").primaryKey(),
    eventId: integer("event_id").notNull(),
    judgeId: integer("judge_id").notNull(),
    projectId: integer("project_id").notNull(),
    criteria: jsonb("criteria").$type<Record<string, number>>().notNull(),
    comment: text("comment"),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at")
      .$defaultFn(() => new Date())
      .notNull(),
  },
  (t) => [
    check("chk_scores_id_pos", sql`score_id > 0`),
    unique("uq_scores_judge_project").on(t.judgeId, t.projectId),
    index("idx_scores_event_id").on(t.eventId),
    foreignKey({
      name: "fk_scores_event_id",
      columns: [t.eventId],
      foreignColumns: [event.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_scores_judge_id",
      columns: [t.judgeId],
      foreignColumns: [user.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_scores_project_id",
      columns: [t.projectId],
      foreignColumns: [project.id],
    }).onDelete("cascade"),
  ]
);

/** Pairwise comparison: a judge picked `winnerId` over `loserId` (Bradley–Terry). */
export const pairwiseVote = pgTable(
  "pairwise_votes",
  {
    id: serial("pairwise_vote_id").primaryKey(),
    eventId: integer("event_id").notNull(),
    judgeId: integer("judge_id").notNull(),
    winnerId: integer("winner_id").notNull(),
    loserId: integer("loser_id").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    check("chk_pairwise_votes_id_pos", sql`pairwise_vote_id > 0`),
    check("chk_pairwise_votes_distinct_projects", sql`winner_id <> loser_id`),
    foreignKey({
      name: "fk_pairwise_votes_event_id",
      columns: [t.eventId],
      foreignColumns: [event.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_pairwise_votes_judge_id",
      columns: [t.judgeId],
      foreignColumns: [user.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_pairwise_votes_winner_id",
      columns: [t.winnerId],
      foreignColumns: [project.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_pairwise_votes_loser_id",
      columns: [t.loserId],
      foreignColumns: [project.id],
    }).onDelete("cascade"),
  ]
);

/* ------------------------------------------------------------------ */
/* Community                                                          */
/* ------------------------------------------------------------------ */

/**
 * A voter's quadratic allocation to one project (T3). `votes` is the number of
 * votes; its cost is votes², and the sum of costs per voter is capped by the
 * event's `voteBudget`. `voterKey` is `user:<id>`, `email:<address>` or
 * `anon:<cookie>` depending on the event's access mode.
 */
export const vote = pgTable(
  "votes",
  {
    id: serial("vote_id").primaryKey(),
    eventId: integer("event_id").notNull(),
    projectId: integer("project_id").notNull(),
    voterKey: text("voter_key").notNull(),
    votes: integer("votes").default(1).notNull(),
    ipAddress: text("ip_address"),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at")
      .$defaultFn(() => new Date())
      .notNull(),
  },
  (t) => [
    check("chk_votes_id_pos", sql`vote_id > 0`),
    check("chk_votes_votes_pos", sql`votes >= 1`),
    unique("uq_votes_project_voter").on(t.projectId, t.voterKey),
    index("idx_votes_event_id").on(t.eventId),
    foreignKey({
      name: "fk_votes_event_id",
      columns: [t.eventId],
      foreignColumns: [event.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_votes_project_id",
      columns: [t.projectId],
      foreignColumns: [project.id],
    }).onDelete("cascade"),
  ]
);

/** Email-gated voting: a one-time code proves control of an address. */
export const voter = pgTable(
  "voters",
  {
    id: serial("voter_id").primaryKey(),
    eventId: integer("event_id").notNull(),
    email: text("email").notNull(),
    codeHash: text("code_hash").notNull(),
    // Session secret handed back after verification, stored hashed.
    sessionHash: text("session_hash"),
    attempts: integer("attempts").default(0).notNull(),
    verifiedAt: timestamp("verified_at"),
    createdAt: createdAt(),
  },
  (t) => [
    check("chk_voters_id_pos", sql`voter_id > 0`),
    check("chk_voters_attempts_nonneg", sql`attempts >= 0`),
    unique("uq_voters_event_email").on(t.eventId, t.email),
    foreignKey({
      name: "fk_voters_event_id",
      columns: [t.eventId],
      foreignColumns: [event.id],
    }).onDelete("cascade"),
  ]
);

export const comment = pgTable(
  "comments",
  {
    id: serial("comment_id").primaryKey(),
    eventId: integer("event_id").notNull(),
    projectId: integer("project_id").notNull(),
    authorId: integer("author_id"),
    authorName: text("author_name"),
    body: text("body").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    check("chk_comments_id_pos", sql`comment_id > 0`),
    foreignKey({
      name: "fk_comments_event_id",
      columns: [t.eventId],
      foreignColumns: [event.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_comments_project_id",
      columns: [t.projectId],
      foreignColumns: [project.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_comments_author_id",
      columns: [t.authorId],
      foreignColumns: [user.id],
    }).onDelete("set null"),
  ]
);

/* ------------------------------------------------------------------ */
/* Operations                                                         */
/* ------------------------------------------------------------------ */

/**
 * Append-only audit trail. Every consequential action writes one row with a
 * human-readable action name; organizers read it in the dashboard.
 */
export const auditLog = pgTable(
  "audit_logs",
  {
    id: serial("audit_log_id").primaryKey(),
    eventId: integer("event_id"),
    actorId: integer("actor_id"),
    actorName: text("actor_name"),
    actorRole: text("actor_role"),
    action: text("action").notNull(),
    target: text("target"),
    detail: jsonb("detail").$type<Record<string, unknown>>(),
    ipAddress: text("ip_address"),
    createdAt: createdAt(),
  },
  (t) => [
    check("chk_audit_logs_id_pos", sql`audit_log_id > 0`),
    index("idx_audit_logs_event_created_at").on(t.eventId, t.createdAt),
  ]
);

/** Webhook subscriptions. Deliveries are HMAC-signed with the subscription's secret. */
export const webhook = pgTable(
  "webhooks",
  {
    id: serial("webhook_id").primaryKey(),
    eventId: integer("event_id"),
    url: text("url").notNull(),
    secret: text("secret").notNull(),
    // Which event types to deliver; empty = all.
    events: jsonb("events").$type<string[]>().default([]).notNull(),
    active: boolean("active").default(true).notNull(),
    createdBy: integer("created_by"),
    createdAt: createdAt(),
  },
  (t) => [
    check("chk_webhooks_id_pos", sql`webhook_id > 0`),
    foreignKey({
      name: "fk_webhooks_event_id",
      columns: [t.eventId],
      foreignColumns: [event.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_webhooks_created_by",
      columns: [t.createdBy],
      foreignColumns: [user.id],
    }).onDelete("set null"),
  ]
);

export const webhookDelivery = pgTable(
  "webhook_deliveries",
  {
    id: serial("webhook_delivery_id").primaryKey(),
    webhookId: integer("webhook_id").notNull(),
    eventType: text("event_type").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>(),
    status: integer("status"),
    ok: boolean("ok").default(false).notNull(),
    error: text("error"),
    createdAt: createdAt(),
  },
  (t) => [
    check("chk_webhook_deliveries_id_pos", sql`webhook_delivery_id > 0`),
    foreignKey({
      name: "fk_webhook_deliveries_webhook_id",
      columns: [t.webhookId],
      foreignColumns: [webhook.id],
    }).onDelete("cascade"),
  ]
);

/**
 * Signed, publicly verifiable certificates (T4): judge participation and prize
 * winners. `signature` is an HMAC over the canonical fields; anyone can
 * re-verify at /certificates/<serial>.
 */
export const certificate = pgTable(
  "certificates",
  {
    id: serial("certificate_id").primaryKey(),
    serial: text("serial").notNull().unique("uq_certificates_serial"),
    eventId: integer("event_id").notNull(),
    subjectId: integer("subject_id"),
    subjectName: text("subject_name").notNull(),
    kind: text("kind").notNull(), // judge | winner | participant
    statement: text("statement").notNull(),
    reviewsCompleted: integer("reviews_completed").default(0).notNull(),
    signature: text("signature").notNull(),
    issuedAt: timestamp("issued_at")
      .$defaultFn(() => new Date())
      .notNull(),
  },
  (t) => [
    check("chk_certificates_id_pos", sql`certificate_id > 0`),
    check("chk_certificates_kind", sql`kind IN ('judge', 'winner', 'participant')`),
    check("chk_certificates_reviews_nonneg", sql`reviews_completed >= 0`),
    foreignKey({
      name: "fk_certificates_event_id",
      columns: [t.eventId],
      foreignColumns: [event.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_certificates_subject_id",
      columns: [t.subjectId],
      foreignColumns: [user.id],
    }).onDelete("set null"),
  ]
);

/* ------------------------------------------------------------------ */
/* Relations                                                          */
/* ------------------------------------------------------------------ */

export const eventRelations = relations(event, ({ many }) => ({
  tracks: many(track),
  prizes: many(prize),
  criteria: many(rubricCriterion),
  teams: many(team),
  projects: many(project),
}));

export const trackRelations = relations(track, ({ one, many }) => ({
  event: one(event, { fields: [track.eventId], references: [event.id] }),
  projects: many(project),
}));

export const prizeRelations = relations(prize, ({ one }) => ({
  event: one(event, { fields: [prize.eventId], references: [event.id] }),
}));

export const rubricRelations = relations(rubricCriterion, ({ one }) => ({
  event: one(event, { fields: [rubricCriterion.eventId], references: [event.id] }),
}));

export const teamRelations = relations(team, ({ one, many }) => ({
  event: one(event, { fields: [team.eventId], references: [event.id] }),
  members: many(teamMember),
  projects: many(project),
}));

export const teamMemberRelations = relations(teamMember, ({ one }) => ({
  team: one(team, { fields: [teamMember.teamId], references: [team.id] }),
  user: one(user, { fields: [teamMember.userId], references: [user.id] }),
}));

export const projectRelations = relations(project, ({ one, many }) => ({
  event: one(event, { fields: [project.eventId], references: [event.id] }),
  team: one(team, { fields: [project.teamId], references: [team.id] }),
  track: one(track, { fields: [project.trackId], references: [track.id] }),
  assignments: many(assignment),
  scores: many(score),
  votes: many(vote),
  comments: many(comment),
}));

export const assignmentRelations = relations(assignment, ({ one }) => ({
  event: one(event, { fields: [assignment.eventId], references: [event.id] }),
  judge: one(user, { fields: [assignment.judgeId], references: [user.id] }),
  project: one(project, { fields: [assignment.projectId], references: [project.id] }),
}));

export const scoreRelations = relations(score, ({ one }) => ({
  event: one(event, { fields: [score.eventId], references: [event.id] }),
  judge: one(user, { fields: [score.judgeId], references: [user.id] }),
  project: one(project, { fields: [score.projectId], references: [project.id] }),
}));

export const commentRelations = relations(comment, ({ one }) => ({
  project: one(project, { fields: [comment.projectId], references: [project.id] }),
  author: one(user, { fields: [comment.authorId], references: [user.id] }),
}));

export type User = typeof user.$inferSelect;
export type Event = typeof event.$inferSelect;
export type Track = typeof track.$inferSelect;
export type Prize = typeof prize.$inferSelect;
export type RubricCriterion = typeof rubricCriterion.$inferSelect;
export type Team = typeof team.$inferSelect;
export type TeamMember = typeof teamMember.$inferSelect;
export type Project = typeof project.$inferSelect;
export type Assignment = typeof assignment.$inferSelect;
export type Score = typeof score.$inferSelect;
export type Vote = typeof vote.$inferSelect;
export type Comment = typeof comment.$inferSelect;
export type Announcement = typeof announcement.$inferSelect;
export type ApiToken = typeof apiToken.$inferSelect;
export type AuditLog = typeof auditLog.$inferSelect;
export type Webhook = typeof webhook.$inferSelect;
export type WebhookDelivery = typeof webhookDelivery.$inferSelect;
export type Certificate = typeof certificate.$inferSelect;
export type PairwiseVote = typeof pairwiseVote.$inferSelect;
export type EventJudge = typeof eventJudge.$inferSelect;
export type JudgeInvite = typeof judgeInvite.$inferSelect;
