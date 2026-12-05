CREATE TYPE "public"."execution_review_state" AS ENUM('pending', 'approved');--> statement-breakpoint
ALTER TABLE "assignments" ADD COLUMN "auditor_user_id" uuid;--> statement-breakpoint
ALTER TABLE "assignments" ADD COLUMN "reviewer_user_id" uuid;--> statement-breakpoint
ALTER TABLE "executions" ADD COLUMN "review_state" "execution_review_state";--> statement-breakpoint
ALTER TABLE "executions" ADD COLUMN "reviewed_by_user_id" uuid;--> statement-breakpoint
ALTER TABLE "executions" ADD COLUMN "reviewed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_auditor_fk" FOREIGN KEY ("tenant_id","auditor_user_id") REFERENCES "public"."users"("tenant_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_reviewer_fk" FOREIGN KEY ("tenant_id","reviewer_user_id") REFERENCES "public"."users"("tenant_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- Owner and admin assign auditors but do not audit (owner feedback of 5 Dec 2026, point 10). The owner's permissions are
-- resolved in code; the admin role's stored row goes here, and the resolver ignores it should it come back.
DELETE FROM "role_permissions" rp USING "roles" r
WHERE rp.role_id = r.id AND r.system_key = 'admin' AND rp.permission_key = 'audits.perform';
