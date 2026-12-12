-- Rename all tables to plural snake_case (eliminating reserved word "user")
-- and standardize constraint/index names with pk_, fk_, uq_, and idx_ prefixes.

ALTER TABLE "user" RENAME TO "users";--> statement-breakpoint
ALTER TABLE "session" RENAME TO "sessions";--> statement-breakpoint
ALTER TABLE "account" RENAME TO "accounts";--> statement-breakpoint
ALTER TABLE "verification" RENAME TO "verifications";--> statement-breakpoint
ALTER TABLE "api_token" RENAME TO "api_tokens";--> statement-breakpoint
ALTER TABLE "event" RENAME TO "events";--> statement-breakpoint
ALTER TABLE "track" RENAME TO "tracks";--> statement-breakpoint
ALTER TABLE "prize" RENAME TO "prizes";--> statement-breakpoint
ALTER TABLE "rubric_criterion" RENAME TO "rubric_criteria";--> statement-breakpoint
ALTER TABLE "registration" RENAME TO "registrations";--> statement-breakpoint
ALTER TABLE "announcement" RENAME TO "announcements";--> statement-breakpoint
ALTER TABLE "team" RENAME TO "teams";--> statement-breakpoint
ALTER TABLE "team_member" RENAME TO "team_members";--> statement-breakpoint
ALTER TABLE "project" RENAME TO "projects";--> statement-breakpoint
ALTER TABLE "event_judge" RENAME TO "event_judges";--> statement-breakpoint
ALTER TABLE "judge_invite" RENAME TO "judge_invites";--> statement-breakpoint
ALTER TABLE "assignment" RENAME TO "assignments";--> statement-breakpoint
ALTER TABLE "score" RENAME TO "scores";--> statement-breakpoint
ALTER TABLE "pairwise_vote" RENAME TO "pairwise_votes";--> statement-breakpoint
ALTER TABLE "vote" RENAME TO "votes";--> statement-breakpoint
ALTER TABLE "voter" RENAME TO "voters";--> statement-breakpoint
ALTER TABLE "comment" RENAME TO "comments";--> statement-breakpoint
ALTER TABLE "audit_log" RENAME TO "audit_logs";--> statement-breakpoint
ALTER TABLE "webhook" RENAME TO "webhooks";--> statement-breakpoint
ALTER TABLE "webhook_delivery" RENAME TO "webhook_deliveries";--> statement-breakpoint
ALTER TABLE "certificate" RENAME TO "certificates";--> statement-breakpoint

-- Primary key constraints (pk_<table>)
ALTER TABLE "users" RENAME CONSTRAINT "user_pkey" TO "pk_users";--> statement-breakpoint
ALTER TABLE "sessions" RENAME CONSTRAINT "session_pkey" TO "pk_sessions";--> statement-breakpoint
ALTER TABLE "accounts" RENAME CONSTRAINT "account_pkey" TO "pk_accounts";--> statement-breakpoint
ALTER TABLE "verifications" RENAME CONSTRAINT "verification_pkey" TO "pk_verifications";--> statement-breakpoint
ALTER TABLE "api_tokens" RENAME CONSTRAINT "api_token_pkey" TO "pk_api_tokens";--> statement-breakpoint
ALTER TABLE "events" RENAME CONSTRAINT "event_pkey" TO "pk_events";--> statement-breakpoint
ALTER TABLE "tracks" RENAME CONSTRAINT "track_pkey" TO "pk_tracks";--> statement-breakpoint
ALTER TABLE "prizes" RENAME CONSTRAINT "prize_pkey" TO "pk_prizes";--> statement-breakpoint
ALTER TABLE "rubric_criteria" RENAME CONSTRAINT "rubric_criterion_pkey" TO "pk_rubric_criteria";--> statement-breakpoint
ALTER TABLE "registrations" RENAME CONSTRAINT "registration_event_id_user_id_pk" TO "pk_registrations";--> statement-breakpoint
ALTER TABLE "announcements" RENAME CONSTRAINT "announcement_pkey" TO "pk_announcements";--> statement-breakpoint
ALTER TABLE "teams" RENAME CONSTRAINT "team_pkey" TO "pk_teams";--> statement-breakpoint
ALTER TABLE "team_members" RENAME CONSTRAINT "team_member_team_id_user_id_pk" TO "pk_team_members";--> statement-breakpoint
ALTER TABLE "projects" RENAME CONSTRAINT "project_pkey" TO "pk_projects";--> statement-breakpoint
ALTER TABLE "event_judges" RENAME CONSTRAINT "event_judge_event_id_user_id_pk" TO "pk_event_judges";--> statement-breakpoint
ALTER TABLE "judge_invites" RENAME CONSTRAINT "judge_invite_pkey" TO "pk_judge_invites";--> statement-breakpoint
ALTER TABLE "assignments" RENAME CONSTRAINT "assignment_pkey" TO "pk_assignments";--> statement-breakpoint
ALTER TABLE "scores" RENAME CONSTRAINT "score_pkey" TO "pk_scores";--> statement-breakpoint
ALTER TABLE "pairwise_votes" RENAME CONSTRAINT "pairwise_vote_pkey" TO "pk_pairwise_votes";--> statement-breakpoint
ALTER TABLE "votes" RENAME CONSTRAINT "vote_pkey" TO "pk_votes";--> statement-breakpoint
ALTER TABLE "voters" RENAME CONSTRAINT "voter_pkey" TO "pk_voters";--> statement-breakpoint
ALTER TABLE "comments" RENAME CONSTRAINT "comment_pkey" TO "pk_comments";--> statement-breakpoint
ALTER TABLE "audit_logs" RENAME CONSTRAINT "audit_log_pkey" TO "pk_audit_logs";--> statement-breakpoint
ALTER TABLE "webhooks" RENAME CONSTRAINT "webhook_pkey" TO "pk_webhooks";--> statement-breakpoint
ALTER TABLE "webhook_deliveries" RENAME CONSTRAINT "webhook_delivery_pkey" TO "pk_webhook_deliveries";--> statement-breakpoint
ALTER TABLE "certificates" RENAME CONSTRAINT "certificate_pkey" TO "pk_certificates";--> statement-breakpoint

-- Unique constraints (uq_<table>_<col>)
ALTER TABLE "users" RENAME CONSTRAINT "user_email_unique" TO "uq_users_email";--> statement-breakpoint
ALTER TABLE "users" RENAME CONSTRAINT "user_username_unique" TO "uq_users_username";--> statement-breakpoint
ALTER TABLE "sessions" RENAME CONSTRAINT "session_token_unique" TO "uq_sessions_token";--> statement-breakpoint
ALTER TABLE "api_tokens" RENAME CONSTRAINT "api_token_token_hash_unique" TO "uq_api_tokens_token_hash";--> statement-breakpoint
ALTER TABLE "events" RENAME CONSTRAINT "event_slug_unique" TO "uq_events_slug";--> statement-breakpoint
ALTER TABLE "teams" RENAME CONSTRAINT "team_invite_token_unique" TO "uq_teams_invite_token";--> statement-breakpoint
ALTER TABLE "judge_invites" RENAME CONSTRAINT "judge_invite_token_unique" TO "uq_judge_invites_token";--> statement-breakpoint
ALTER TABLE "assignments" RENAME CONSTRAINT "assignment_judge_id_project_id_unique" TO "uq_assignments_judge_project";--> statement-breakpoint
ALTER TABLE "scores" RENAME CONSTRAINT "score_judge_id_project_id_unique" TO "uq_scores_judge_project";--> statement-breakpoint
ALTER TABLE "votes" RENAME CONSTRAINT "vote_project_id_voter_key_unique" TO "uq_votes_project_voter";--> statement-breakpoint
ALTER TABLE "voters" RENAME CONSTRAINT "voter_event_id_email_unique" TO "uq_voters_event_email";--> statement-breakpoint
ALTER TABLE "certificates" RENAME CONSTRAINT "certificate_serial_unique" TO "uq_certificates_serial";--> statement-breakpoint

-- Foreign key constraints (fk_<table>_<col>)
ALTER TABLE "accounts" RENAME CONSTRAINT "account_user_id_user_id_fk" TO "fk_accounts_user_id";--> statement-breakpoint
ALTER TABLE "announcements" RENAME CONSTRAINT "announcement_author_id_user_id_fk" TO "fk_announcements_author_id";--> statement-breakpoint
ALTER TABLE "announcements" RENAME CONSTRAINT "announcement_event_id_event_id_fk" TO "fk_announcements_event_id";--> statement-breakpoint
ALTER TABLE "api_tokens" RENAME CONSTRAINT "api_token_user_id_user_id_fk" TO "fk_api_tokens_user_id";--> statement-breakpoint
ALTER TABLE "assignments" RENAME CONSTRAINT "assignment_event_id_event_id_fk" TO "fk_assignments_event_id";--> statement-breakpoint
ALTER TABLE "assignments" RENAME CONSTRAINT "assignment_judge_id_user_id_fk" TO "fk_assignments_judge_id";--> statement-breakpoint
ALTER TABLE "assignments" RENAME CONSTRAINT "assignment_project_id_project_id_fk" TO "fk_assignments_project_id";--> statement-breakpoint
ALTER TABLE "certificates" RENAME CONSTRAINT "certificate_event_id_event_id_fk" TO "fk_certificates_event_id";--> statement-breakpoint
ALTER TABLE "certificates" RENAME CONSTRAINT "certificate_subject_id_user_id_fk" TO "fk_certificates_subject_id";--> statement-breakpoint
ALTER TABLE "comments" RENAME CONSTRAINT "comment_author_id_user_id_fk" TO "fk_comments_author_id";--> statement-breakpoint
ALTER TABLE "comments" RENAME CONSTRAINT "comment_event_id_event_id_fk" TO "fk_comments_event_id";--> statement-breakpoint
ALTER TABLE "comments" RENAME CONSTRAINT "comment_project_id_project_id_fk" TO "fk_comments_project_id";--> statement-breakpoint
ALTER TABLE "events" RENAME CONSTRAINT "event_created_by_user_id_fk" TO "fk_events_created_by";--> statement-breakpoint
ALTER TABLE "event_judges" RENAME CONSTRAINT "event_judge_event_id_event_id_fk" TO "fk_event_judges_event_id";--> statement-breakpoint
ALTER TABLE "event_judges" RENAME CONSTRAINT "event_judge_user_id_user_id_fk" TO "fk_event_judges_user_id";--> statement-breakpoint
ALTER TABLE "judge_invites" RENAME CONSTRAINT "judge_invite_accepted_by_user_id_fk" TO "fk_judge_invites_accepted_by";--> statement-breakpoint
ALTER TABLE "judge_invites" RENAME CONSTRAINT "judge_invite_event_id_event_id_fk" TO "fk_judge_invites_event_id";--> statement-breakpoint
ALTER TABLE "judge_invites" RENAME CONSTRAINT "judge_invite_invited_by_user_id_fk" TO "fk_judge_invites_invited_by";--> statement-breakpoint
ALTER TABLE "pairwise_votes" RENAME CONSTRAINT "pairwise_vote_event_id_event_id_fk" TO "fk_pairwise_votes_event_id";--> statement-breakpoint
ALTER TABLE "pairwise_votes" RENAME CONSTRAINT "pairwise_vote_judge_id_user_id_fk" TO "fk_pairwise_votes_judge_id";--> statement-breakpoint
ALTER TABLE "pairwise_votes" RENAME CONSTRAINT "pairwise_vote_loser_id_project_id_fk" TO "fk_pairwise_votes_loser_id";--> statement-breakpoint
ALTER TABLE "pairwise_votes" RENAME CONSTRAINT "pairwise_vote_winner_id_project_id_fk" TO "fk_pairwise_votes_winner_id";--> statement-breakpoint
ALTER TABLE "prizes" RENAME CONSTRAINT "prize_event_id_event_id_fk" TO "fk_prizes_event_id";--> statement-breakpoint
ALTER TABLE "prizes" RENAME CONSTRAINT "prize_track_id_track_id_fk" TO "fk_prizes_track_id";--> statement-breakpoint
ALTER TABLE "projects" RENAME CONSTRAINT "project_event_id_event_id_fk" TO "fk_projects_event_id";--> statement-breakpoint
ALTER TABLE "projects" RENAME CONSTRAINT "project_team_id_team_id_fk" TO "fk_projects_team_id";--> statement-breakpoint
ALTER TABLE "projects" RENAME CONSTRAINT "project_track_id_track_id_fk" TO "fk_projects_track_id";--> statement-breakpoint
ALTER TABLE "registrations" RENAME CONSTRAINT "registration_event_id_event_id_fk" TO "fk_registrations_event_id";--> statement-breakpoint
ALTER TABLE "registrations" RENAME CONSTRAINT "registration_user_id_user_id_fk" TO "fk_registrations_user_id";--> statement-breakpoint
ALTER TABLE "rubric_criteria" RENAME CONSTRAINT "rubric_criterion_event_id_event_id_fk" TO "fk_rubric_criteria_event_id";--> statement-breakpoint
ALTER TABLE "scores" RENAME CONSTRAINT "score_event_id_event_id_fk" TO "fk_scores_event_id";--> statement-breakpoint
ALTER TABLE "scores" RENAME CONSTRAINT "score_judge_id_user_id_fk" TO "fk_scores_judge_id";--> statement-breakpoint
ALTER TABLE "scores" RENAME CONSTRAINT "score_project_id_project_id_fk" TO "fk_scores_project_id";--> statement-breakpoint
ALTER TABLE "sessions" RENAME CONSTRAINT "session_user_id_user_id_fk" TO "fk_sessions_user_id";--> statement-breakpoint
ALTER TABLE "teams" RENAME CONSTRAINT "team_event_id_event_id_fk" TO "fk_teams_event_id";--> statement-breakpoint
ALTER TABLE "team_members" RENAME CONSTRAINT "team_member_team_id_team_id_fk" TO "fk_team_members_team_id";--> statement-breakpoint
ALTER TABLE "team_members" RENAME CONSTRAINT "team_member_user_id_user_id_fk" TO "fk_team_members_user_id";--> statement-breakpoint
ALTER TABLE "tracks" RENAME CONSTRAINT "track_event_id_event_id_fk" TO "fk_tracks_event_id";--> statement-breakpoint
ALTER TABLE "votes" RENAME CONSTRAINT "vote_event_id_event_id_fk" TO "fk_votes_event_id";--> statement-breakpoint
ALTER TABLE "votes" RENAME CONSTRAINT "vote_project_id_project_id_fk" TO "fk_votes_project_id";--> statement-breakpoint
ALTER TABLE "voters" RENAME CONSTRAINT "voter_event_id_event_id_fk" TO "fk_voters_event_id";--> statement-breakpoint
ALTER TABLE "webhooks" RENAME CONSTRAINT "webhook_created_by_user_id_fk" TO "fk_webhooks_created_by";--> statement-breakpoint
ALTER TABLE "webhooks" RENAME CONSTRAINT "webhook_event_id_event_id_fk" TO "fk_webhooks_event_id";--> statement-breakpoint
ALTER TABLE "webhook_deliveries" RENAME CONSTRAINT "webhook_delivery_webhook_id_webhook_id_fk" TO "fk_webhook_deliveries_webhook_id";--> statement-breakpoint

-- Indexes (idx_<table>_<cols>)
ALTER INDEX "project_event_status_idx" RENAME TO "idx_projects_event_status";--> statement-breakpoint
ALTER INDEX "assignment_event_idx" RENAME TO "idx_assignments_event_id";--> statement-breakpoint
ALTER INDEX "score_event_idx" RENAME TO "idx_scores_event_id";--> statement-breakpoint
ALTER INDEX "vote_event_idx" RENAME TO "idx_votes_event_id";--> statement-breakpoint
ALTER INDEX "audit_event_idx" RENAME TO "idx_audit_logs_event_created_at";
