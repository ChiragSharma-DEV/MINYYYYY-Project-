-- Convert all entity primary keys and foreign keys from text to numeric
-- auto-incrementing SERIAL / INTEGER columns and enforce domain CHECK constraints.
-- Rebuilds tables cleanly in dependency order so sequences start at 1.

DROP TABLE IF EXISTS
  "webhook_deliveries",
  "webhooks",
  "audit_logs",
  "certificates",
  "comments",
  "votes",
  "voters",
  "pairwise_votes",
  "scores",
  "assignments",
  "judge_invites",
  "event_judges",
  "projects",
  "team_members",
  "teams",
  "announcements",
  "registrations",
  "rubric_criteria",
  "prizes",
  "tracks",
  "events",
  "api_tokens",
  "verifications",
  "accounts",
  "sessions",
  "users"
CASCADE;

--> statement-breakpoint
CREATE TABLE "accounts" (
	"auth_account_id" serial NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" integer NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL,
	CONSTRAINT "pk_accounts" PRIMARY KEY("auth_account_id"),
	CONSTRAINT "chk_accounts_id_pos" CHECK (auth_account_id > 0)
);

--> statement-breakpoint
CREATE TABLE "announcements" (
	"announcement_id" serial NOT NULL,
	"event_id" integer NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"pinned" boolean DEFAULT false NOT NULL,
	"author_id" integer,
	"created_at" timestamp NOT NULL,
	CONSTRAINT "pk_announcements" PRIMARY KEY("announcement_id"),
	CONSTRAINT "chk_announcements_id_pos" CHECK (announcement_id > 0)
);

--> statement-breakpoint
CREATE TABLE "api_tokens" (
	"api_token_id" serial NOT NULL,
	"token_hash" text NOT NULL,
	"prefix" text NOT NULL,
	"user_id" integer NOT NULL,
	"label" text,
	"created_at" timestamp NOT NULL,
	"last_used_at" timestamp,
	CONSTRAINT "pk_api_tokens" PRIMARY KEY("api_token_id"),
	CONSTRAINT "uq_api_tokens_token_hash" UNIQUE("token_hash"),
	CONSTRAINT "chk_api_tokens_id_pos" CHECK (api_token_id > 0)
);

--> statement-breakpoint
CREATE TABLE "assignments" (
	"assignment_id" serial NOT NULL,
	"event_id" integer NOT NULL,
	"judge_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"batch" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp NOT NULL,
	CONSTRAINT "pk_assignments" PRIMARY KEY("assignment_id"),
	CONSTRAINT "uq_assignments_judge_project" UNIQUE("judge_id","project_id"),
	CONSTRAINT "chk_assignments_id_pos" CHECK (assignment_id > 0),
	CONSTRAINT "chk_assignments_batch_pos" CHECK (batch >= 1)
);

--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"audit_log_id" serial NOT NULL,
	"event_id" integer,
	"actor_id" integer,
	"actor_name" text,
	"actor_role" text,
	"action" text NOT NULL,
	"target" text,
	"detail" jsonb,
	"ip_address" text,
	"created_at" timestamp NOT NULL,
	CONSTRAINT "pk_audit_logs" PRIMARY KEY("audit_log_id"),
	CONSTRAINT "chk_audit_logs_id_pos" CHECK (audit_log_id > 0)
);

--> statement-breakpoint
CREATE TABLE "certificates" (
	"certificate_id" serial NOT NULL,
	"serial" text NOT NULL,
	"event_id" integer NOT NULL,
	"subject_id" integer,
	"subject_name" text NOT NULL,
	"kind" text NOT NULL,
	"statement" text NOT NULL,
	"reviews_completed" integer DEFAULT 0 NOT NULL,
	"signature" text NOT NULL,
	"issued_at" timestamp NOT NULL,
	CONSTRAINT "pk_certificates" PRIMARY KEY("certificate_id"),
	CONSTRAINT "uq_certificates_serial" UNIQUE("serial"),
	CONSTRAINT "chk_certificates_id_pos" CHECK (certificate_id > 0),
	CONSTRAINT "chk_certificates_kind" CHECK (kind IN ('judge', 'winner', 'participant')),
	CONSTRAINT "chk_certificates_reviews_nonneg" CHECK (reviews_completed >= 0)
);

--> statement-breakpoint
CREATE TABLE "comments" (
	"comment_id" serial NOT NULL,
	"event_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"author_id" integer,
	"author_name" text,
	"body" text NOT NULL,
	"created_at" timestamp NOT NULL,
	CONSTRAINT "pk_comments" PRIMARY KEY("comment_id"),
	CONSTRAINT "chk_comments_id_pos" CHECK (comment_id > 0)
);

--> statement-breakpoint
CREATE TABLE "events" (
	"event_id" serial NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"tagline" text,
	"description" text,
	"content" jsonb,
	"rules" jsonb,
	"mode" text DEFAULT 'online' NOT NULL,
	"location" text,
	"hue" integer DEFAULT 250 NOT NULL,
	"visibility" text DEFAULT 'published' NOT NULL,
	"submissions_open" timestamp,
	"submissions_close" timestamp NOT NULL,
	"judging_close" timestamp,
	"voting_open" timestamp,
	"voting_close" timestamp,
	"results_published" boolean DEFAULT false NOT NULL,
	"is_fixture" boolean DEFAULT false NOT NULL,
	"max_team_size" integer DEFAULT 4 NOT NULL,
	"reviews_per_project" integer DEFAULT 3 NOT NULL,
	"voting_access" text DEFAULT 'authenticated' NOT NULL,
	"voting_email_domains" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"vote_budget" integer DEFAULT 16 NOT NULL,
	"voting_mode" text DEFAULT 'quadratic' NOT NULL,
	"voting_shortlist_size" integer DEFAULT 0 NOT NULL,
	"voting_electorate_lock_at" timestamp,
	"created_by" integer,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL,
	CONSTRAINT "pk_events" PRIMARY KEY("event_id"),
	CONSTRAINT "uq_events_slug" UNIQUE("slug"),
	CONSTRAINT "chk_events_id_pos" CHECK (event_id > 0),
	CONSTRAINT "chk_events_mode" CHECK (mode IN ('online', 'in-person', 'hybrid')),
	CONSTRAINT "chk_events_visibility" CHECK (visibility IN ('draft', 'published')),
	CONSTRAINT "chk_events_hue_range" CHECK (hue >= 0 AND hue <= 360),
	CONSTRAINT "chk_events_max_team_size" CHECK (max_team_size >= 1 AND max_team_size <= 20),
	CONSTRAINT "chk_events_reviews_per_project" CHECK (reviews_per_project >= 1 AND reviews_per_project <= 10),
	CONSTRAINT "chk_events_voting_access" CHECK (voting_access IN ('open', 'email', 'authenticated')),
	CONSTRAINT "chk_events_vote_budget" CHECK (vote_budget >= 1 AND vote_budget <= 400),
	CONSTRAINT "chk_events_voting_mode" CHECK (voting_mode IN ('quadratic', 'writeup')),
	CONSTRAINT "chk_events_voting_shortlist_size" CHECK (voting_shortlist_size >= 0)
);

--> statement-breakpoint
CREATE TABLE "event_judges" (
	"event_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"track_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp NOT NULL,
	CONSTRAINT "pk_event_judges" PRIMARY KEY("event_id","user_id"),
	CONSTRAINT "chk_event_judges_event_id_pos" CHECK (event_id > 0),
	CONSTRAINT "chk_event_judges_user_id_pos" CHECK (user_id > 0)
);

--> statement-breakpoint
CREATE TABLE "judge_invites" (
	"judge_invite_id" serial NOT NULL,
	"event_id" integer NOT NULL,
	"email" text NOT NULL,
	"token" text NOT NULL,
	"track_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"invited_by" integer,
	"accepted_by" integer,
	"accepted_at" timestamp,
	"created_at" timestamp NOT NULL,
	CONSTRAINT "pk_judge_invites" PRIMARY KEY("judge_invite_id"),
	CONSTRAINT "uq_judge_invites_token" UNIQUE("token"),
	CONSTRAINT "chk_judge_invites_id_pos" CHECK (judge_invite_id > 0)
);

--> statement-breakpoint
CREATE TABLE "pairwise_votes" (
	"pairwise_vote_id" serial NOT NULL,
	"event_id" integer NOT NULL,
	"judge_id" integer NOT NULL,
	"winner_id" integer NOT NULL,
	"loser_id" integer NOT NULL,
	"created_at" timestamp NOT NULL,
	CONSTRAINT "pk_pairwise_votes" PRIMARY KEY("pairwise_vote_id"),
	CONSTRAINT "chk_pairwise_votes_id_pos" CHECK (pairwise_vote_id > 0),
	CONSTRAINT "chk_pairwise_votes_distinct_projects" CHECK (winner_id <> loser_id)
);

--> statement-breakpoint
CREATE TABLE "prizes" (
	"prize_id" serial NOT NULL,
	"event_id" integer NOT NULL,
	"kind" text DEFAULT 'overall' NOT NULL,
	"track_id" integer,
	"name" text NOT NULL,
	"description" text,
	"amount" text,
	"rank" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "pk_prizes" PRIMARY KEY("prize_id"),
	CONSTRAINT "chk_prizes_id_pos" CHECK (prize_id > 0),
	CONSTRAINT "chk_prizes_kind" CHECK (kind IN ('overall', 'track', 'community')),
	CONSTRAINT "chk_prizes_rank_pos" CHECK (rank >= 1)
);

--> statement-breakpoint
CREATE TABLE "projects" (
	"project_id" serial NOT NULL,
	"event_id" integer NOT NULL,
	"team_id" integer,
	"track_id" integer,
	"title" text NOT NULL,
	"tagline" text,
	"description" text,
	"content" jsonb,
	"thumbnail_url" text,
	"video_url" text,
	"repo_url" text,
	"live_url" text,
	"tech_tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"submitted_at" timestamp,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL,
	CONSTRAINT "pk_projects" PRIMARY KEY("project_id"),
	CONSTRAINT "chk_projects_id_pos" CHECK (project_id > 0),
	CONSTRAINT "chk_projects_status" CHECK (status IN ('draft', 'submitted'))
);

--> statement-breakpoint
CREATE TABLE "registrations" (
	"event_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"created_at" timestamp NOT NULL,
	CONSTRAINT "pk_registrations" PRIMARY KEY("event_id","user_id"),
	CONSTRAINT "chk_registrations_event_id_pos" CHECK (event_id > 0),
	CONSTRAINT "chk_registrations_user_id_pos" CHECK (user_id > 0)
);

--> statement-breakpoint
CREATE TABLE "rubric_criteria" (
	"rubric_criterion_id" serial NOT NULL,
	"event_id" integer NOT NULL,
	"key" text NOT NULL,
	"label" text NOT NULL,
	"description" text,
	"weight" real DEFAULT 1 NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "pk_rubric_criteria" PRIMARY KEY("rubric_criterion_id"),
	CONSTRAINT "chk_rubric_criteria_id_pos" CHECK (rubric_criterion_id > 0),
	CONSTRAINT "chk_rubric_criteria_weight_pos" CHECK (weight > 0),
	CONSTRAINT "chk_rubric_criteria_position_nonneg" CHECK (position >= 0)
);

--> statement-breakpoint
CREATE TABLE "scores" (
	"score_id" serial NOT NULL,
	"event_id" integer NOT NULL,
	"judge_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"criteria" jsonb NOT NULL,
	"comment" text,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL,
	CONSTRAINT "pk_scores" PRIMARY KEY("score_id"),
	CONSTRAINT "uq_scores_judge_project" UNIQUE("judge_id","project_id"),
	CONSTRAINT "chk_scores_id_pos" CHECK (score_id > 0)
);

--> statement-breakpoint
CREATE TABLE "sessions" (
	"session_id" serial NOT NULL,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" integer NOT NULL,
	"impersonated_by" text,
	CONSTRAINT "pk_sessions" PRIMARY KEY("session_id"),
	CONSTRAINT "uq_sessions_token" UNIQUE("token"),
	CONSTRAINT "chk_sessions_id_pos" CHECK (session_id > 0)
);

--> statement-breakpoint
CREATE TABLE "teams" (
	"team_id" serial NOT NULL,
	"event_id" integer NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"looking_for_members" boolean DEFAULT false NOT NULL,
	"invite_token" text NOT NULL,
	"created_at" timestamp NOT NULL,
	CONSTRAINT "pk_teams" PRIMARY KEY("team_id"),
	CONSTRAINT "uq_teams_invite_token" UNIQUE("invite_token"),
	CONSTRAINT "chk_teams_id_pos" CHECK (team_id > 0)
);

--> statement-breakpoint
CREATE TABLE "team_members" (
	"team_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"role" text DEFAULT 'member' NOT NULL,
	"joined_at" timestamp NOT NULL,
	CONSTRAINT "pk_team_members" PRIMARY KEY("team_id","user_id"),
	CONSTRAINT "chk_team_members_role" CHECK (role IN ('owner', 'member'))
);

--> statement-breakpoint
CREATE TABLE "tracks" (
	"track_id" serial NOT NULL,
	"event_id" integer NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"position" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "pk_tracks" PRIMARY KEY("track_id"),
	CONSTRAINT "chk_tracks_id_pos" CHECK (track_id > 0),
	CONSTRAINT "chk_tracks_position_nonneg" CHECK (position >= 0)
);

--> statement-breakpoint
CREATE TABLE "users" (
	"user_id" serial NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean NOT NULL,
	"image" text,
	"role" text DEFAULT 'participant' NOT NULL,
	"banned" boolean DEFAULT false,
	"ban_reason" text,
	"ban_expires" timestamp,
	"username" text,
	"headline" text,
	"bio" text,
	"location" text,
	"website_url" text,
	"github_url" text,
	"skills" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"looking_for_team" boolean DEFAULT false NOT NULL,
	"points" integer DEFAULT 0 NOT NULL,
	"prize_usd" integer DEFAULT 0 NOT NULL,
	"awards_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL,
	CONSTRAINT "pk_users" PRIMARY KEY("user_id"),
	CONSTRAINT "uq_users_email" UNIQUE("email"),
	CONSTRAINT "uq_users_username" UNIQUE("username"),
	CONSTRAINT "chk_users_id_pos" CHECK (user_id > 0),
	CONSTRAINT "chk_users_role" CHECK (role IN ('participant', 'judge', 'organizer', 'admin')),
	CONSTRAINT "chk_users_points_nonneg" CHECK (points >= 0),
	CONSTRAINT "chk_users_prize_usd_nonneg" CHECK (prize_usd >= 0),
	CONSTRAINT "chk_users_awards_count_nonneg" CHECK (awards_count >= 0)
);

--> statement-breakpoint
CREATE TABLE "verifications" (
	"verification_id" serial NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp,
	"updated_at" timestamp,
	CONSTRAINT "pk_verifications" PRIMARY KEY("verification_id"),
	CONSTRAINT "chk_verifications_id_pos" CHECK (verification_id > 0)
);

--> statement-breakpoint
CREATE TABLE "votes" (
	"vote_id" serial NOT NULL,
	"event_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"voter_key" text NOT NULL,
	"votes" integer DEFAULT 1 NOT NULL,
	"ip_address" text,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL,
	CONSTRAINT "pk_votes" PRIMARY KEY("vote_id"),
	CONSTRAINT "uq_votes_project_voter" UNIQUE("project_id","voter_key"),
	CONSTRAINT "chk_votes_id_pos" CHECK (vote_id > 0),
	CONSTRAINT "chk_votes_votes_pos" CHECK (votes >= 1)
);

--> statement-breakpoint
CREATE TABLE "voters" (
	"voter_id" serial NOT NULL,
	"event_id" integer NOT NULL,
	"email" text NOT NULL,
	"code_hash" text NOT NULL,
	"session_hash" text,
	"attempts" integer DEFAULT 0 NOT NULL,
	"verified_at" timestamp,
	"created_at" timestamp NOT NULL,
	CONSTRAINT "pk_voters" PRIMARY KEY("voter_id"),
	CONSTRAINT "uq_voters_event_email" UNIQUE("event_id","email"),
	CONSTRAINT "chk_voters_id_pos" CHECK (voter_id > 0),
	CONSTRAINT "chk_voters_attempts_nonneg" CHECK (attempts >= 0)
);

--> statement-breakpoint
CREATE TABLE "webhooks" (
	"webhook_id" serial NOT NULL,
	"event_id" integer,
	"url" text NOT NULL,
	"secret" text NOT NULL,
	"events" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_by" integer,
	"created_at" timestamp NOT NULL,
	CONSTRAINT "pk_webhooks" PRIMARY KEY("webhook_id"),
	CONSTRAINT "chk_webhooks_id_pos" CHECK (webhook_id > 0)
);

--> statement-breakpoint
CREATE TABLE "webhook_deliveries" (
	"webhook_delivery_id" serial NOT NULL,
	"webhook_id" integer NOT NULL,
	"event_type" text NOT NULL,
	"payload" jsonb,
	"status" integer,
	"ok" boolean DEFAULT false NOT NULL,
	"error" text,
	"created_at" timestamp NOT NULL,
	CONSTRAINT "pk_webhook_deliveries" PRIMARY KEY("webhook_delivery_id"),
	CONSTRAINT "chk_webhook_deliveries_id_pos" CHECK (webhook_delivery_id > 0)
);

--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "fk_accounts_user_id" FOREIGN KEY ("user_id") REFERENCES "public"."users"("user_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "announcements" ADD CONSTRAINT "fk_announcements_event_id" FOREIGN KEY ("event_id") REFERENCES "public"."events"("event_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "announcements" ADD CONSTRAINT "fk_announcements_author_id" FOREIGN KEY ("author_id") REFERENCES "public"."users"("user_id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "api_tokens" ADD CONSTRAINT "fk_api_tokens_user_id" FOREIGN KEY ("user_id") REFERENCES "public"."users"("user_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "fk_assignments_event_id" FOREIGN KEY ("event_id") REFERENCES "public"."events"("event_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "fk_assignments_judge_id" FOREIGN KEY ("judge_id") REFERENCES "public"."users"("user_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "fk_assignments_project_id" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("project_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "certificates" ADD CONSTRAINT "fk_certificates_event_id" FOREIGN KEY ("event_id") REFERENCES "public"."events"("event_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "certificates" ADD CONSTRAINT "fk_certificates_subject_id" FOREIGN KEY ("subject_id") REFERENCES "public"."users"("user_id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "fk_comments_event_id" FOREIGN KEY ("event_id") REFERENCES "public"."events"("event_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "fk_comments_project_id" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("project_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "fk_comments_author_id" FOREIGN KEY ("author_id") REFERENCES "public"."users"("user_id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "fk_events_created_by" FOREIGN KEY ("created_by") REFERENCES "public"."users"("user_id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "event_judges" ADD CONSTRAINT "fk_event_judges_event_id" FOREIGN KEY ("event_id") REFERENCES "public"."events"("event_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "event_judges" ADD CONSTRAINT "fk_event_judges_user_id" FOREIGN KEY ("user_id") REFERENCES "public"."users"("user_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "judge_invites" ADD CONSTRAINT "fk_judge_invites_event_id" FOREIGN KEY ("event_id") REFERENCES "public"."events"("event_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "judge_invites" ADD CONSTRAINT "fk_judge_invites_invited_by" FOREIGN KEY ("invited_by") REFERENCES "public"."users"("user_id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "judge_invites" ADD CONSTRAINT "fk_judge_invites_accepted_by" FOREIGN KEY ("accepted_by") REFERENCES "public"."users"("user_id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "pairwise_votes" ADD CONSTRAINT "fk_pairwise_votes_event_id" FOREIGN KEY ("event_id") REFERENCES "public"."events"("event_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "pairwise_votes" ADD CONSTRAINT "fk_pairwise_votes_judge_id" FOREIGN KEY ("judge_id") REFERENCES "public"."users"("user_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "pairwise_votes" ADD CONSTRAINT "fk_pairwise_votes_winner_id" FOREIGN KEY ("winner_id") REFERENCES "public"."projects"("project_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "pairwise_votes" ADD CONSTRAINT "fk_pairwise_votes_loser_id" FOREIGN KEY ("loser_id") REFERENCES "public"."projects"("project_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "prizes" ADD CONSTRAINT "fk_prizes_event_id" FOREIGN KEY ("event_id") REFERENCES "public"."events"("event_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "prizes" ADD CONSTRAINT "fk_prizes_track_id" FOREIGN KEY ("track_id") REFERENCES "public"."tracks"("track_id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "fk_projects_event_id" FOREIGN KEY ("event_id") REFERENCES "public"."events"("event_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "fk_projects_team_id" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("team_id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "fk_projects_track_id" FOREIGN KEY ("track_id") REFERENCES "public"."tracks"("track_id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "registrations" ADD CONSTRAINT "fk_registrations_event_id" FOREIGN KEY ("event_id") REFERENCES "public"."events"("event_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "registrations" ADD CONSTRAINT "fk_registrations_user_id" FOREIGN KEY ("user_id") REFERENCES "public"."users"("user_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "rubric_criteria" ADD CONSTRAINT "fk_rubric_criteria_event_id" FOREIGN KEY ("event_id") REFERENCES "public"."events"("event_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "scores" ADD CONSTRAINT "fk_scores_event_id" FOREIGN KEY ("event_id") REFERENCES "public"."events"("event_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "scores" ADD CONSTRAINT "fk_scores_judge_id" FOREIGN KEY ("judge_id") REFERENCES "public"."users"("user_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "scores" ADD CONSTRAINT "fk_scores_project_id" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("project_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "fk_sessions_user_id" FOREIGN KEY ("user_id") REFERENCES "public"."users"("user_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "teams" ADD CONSTRAINT "fk_teams_event_id" FOREIGN KEY ("event_id") REFERENCES "public"."events"("event_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "team_members" ADD CONSTRAINT "fk_team_members_team_id" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("team_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "team_members" ADD CONSTRAINT "fk_team_members_user_id" FOREIGN KEY ("user_id") REFERENCES "public"."users"("user_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "tracks" ADD CONSTRAINT "fk_tracks_event_id" FOREIGN KEY ("event_id") REFERENCES "public"."events"("event_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "votes" ADD CONSTRAINT "fk_votes_event_id" FOREIGN KEY ("event_id") REFERENCES "public"."events"("event_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "votes" ADD CONSTRAINT "fk_votes_project_id" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("project_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "voters" ADD CONSTRAINT "fk_voters_event_id" FOREIGN KEY ("event_id") REFERENCES "public"."events"("event_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "webhooks" ADD CONSTRAINT "fk_webhooks_event_id" FOREIGN KEY ("event_id") REFERENCES "public"."events"("event_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "webhooks" ADD CONSTRAINT "fk_webhooks_created_by" FOREIGN KEY ("created_by") REFERENCES "public"."users"("user_id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "webhook_deliveries" ADD CONSTRAINT "fk_webhook_deliveries_webhook_id" FOREIGN KEY ("webhook_id") REFERENCES "public"."webhooks"("webhook_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "idx_assignments_event_id" ON "assignments" USING btree ("event_id");
--> statement-breakpoint
CREATE INDEX "idx_audit_logs_event_created_at" ON "audit_logs" USING btree ("event_id","created_at");
--> statement-breakpoint
CREATE INDEX "idx_projects_event_status" ON "projects" USING btree ("event_id","status");
--> statement-breakpoint
CREATE INDEX "idx_scores_event_id" ON "scores" USING btree ("event_id");
--> statement-breakpoint
CREATE INDEX "idx_votes_event_id" ON "votes" USING btree ("event_id");
