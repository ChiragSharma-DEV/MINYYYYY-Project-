-- Use descriptive primary key column names (<entity>_id) across all single-PK tables.
-- Note: "accounts" already has an OAuth provider "account_id" column, so its PK is "auth_account_id".

ALTER TABLE "users" RENAME COLUMN "id" TO "user_id";--> statement-breakpoint
ALTER TABLE "sessions" RENAME COLUMN "id" TO "session_id";--> statement-breakpoint
ALTER TABLE "accounts" RENAME COLUMN "id" TO "auth_account_id";--> statement-breakpoint
ALTER TABLE "verifications" RENAME COLUMN "id" TO "verification_id";--> statement-breakpoint
ALTER TABLE "api_tokens" RENAME COLUMN "id" TO "api_token_id";--> statement-breakpoint
ALTER TABLE "events" RENAME COLUMN "id" TO "event_id";--> statement-breakpoint
ALTER TABLE "tracks" RENAME COLUMN "id" TO "track_id";--> statement-breakpoint
ALTER TABLE "prizes" RENAME COLUMN "id" TO "prize_id";--> statement-breakpoint
ALTER TABLE "rubric_criteria" RENAME COLUMN "id" TO "rubric_criterion_id";--> statement-breakpoint
ALTER TABLE "announcements" RENAME COLUMN "id" TO "announcement_id";--> statement-breakpoint
ALTER TABLE "teams" RENAME COLUMN "id" TO "team_id";--> statement-breakpoint
ALTER TABLE "projects" RENAME COLUMN "id" TO "project_id";--> statement-breakpoint
ALTER TABLE "judge_invites" RENAME COLUMN "id" TO "judge_invite_id";--> statement-breakpoint
ALTER TABLE "assignments" RENAME COLUMN "id" TO "assignment_id";--> statement-breakpoint
ALTER TABLE "scores" RENAME COLUMN "id" TO "score_id";--> statement-breakpoint
ALTER TABLE "pairwise_votes" RENAME COLUMN "id" TO "pairwise_vote_id";--> statement-breakpoint
ALTER TABLE "votes" RENAME COLUMN "id" TO "vote_id";--> statement-breakpoint
ALTER TABLE "voters" RENAME COLUMN "id" TO "voter_id";--> statement-breakpoint
ALTER TABLE "comments" RENAME COLUMN "id" TO "comment_id";--> statement-breakpoint
ALTER TABLE "audit_logs" RENAME COLUMN "id" TO "audit_log_id";--> statement-breakpoint
ALTER TABLE "webhooks" RENAME COLUMN "id" TO "webhook_id";--> statement-breakpoint
ALTER TABLE "webhook_deliveries" RENAME COLUMN "id" TO "webhook_delivery_id";--> statement-breakpoint
ALTER TABLE "certificates" RENAME COLUMN "id" TO "certificate_id";
