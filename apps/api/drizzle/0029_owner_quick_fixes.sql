CREATE TABLE "problem_report_views" (
	"tenant_id" uuid NOT NULL,
	"report_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "problem_report_views_report_id_user_id_pk" PRIMARY KEY("report_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "email_notifications" SET DEFAULT false;--> statement-breakpoint
ALTER TABLE "problem_report_views" ADD CONSTRAINT "problem_report_views_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "problem_report_views" ADD CONSTRAINT "problem_report_views_report_fk" FOREIGN KEY ("tenant_id","report_id") REFERENCES "public"."problem_reports"("tenant_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "problem_report_views" ADD CONSTRAINT "problem_report_views_user_fk" FOREIGN KEY ("tenant_id","user_id") REFERENCES "public"."users"("tenant_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- Tenant isolation like every other tenant table (see 0010 and 0020 for the pattern).
ALTER TABLE "problem_report_views" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "problem_report_views" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY tenant_isolation ON "problem_report_views" USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid) WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON problem_report_views TO edildy_app, edildy_platform;
