CREATE TABLE "agent_templates" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"required_integrations" text[] NOT NULL,
	"allowed_tools" text[] NOT NULL,
	"system_prompt" text NOT NULL,
	"default_config" jsonb,
	"category" text,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "agent_templates_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "agents" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"template_id" text,
	"name" text NOT NULL,
	"description" text,
	"integration_ids" text[] NOT NULL,
	"system_prompt" text,
	"config" jsonb NOT NULL,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "integrations" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"provider" text NOT NULL,
	"name" text,
	"external_id" text,
	"access_token" text NOT NULL,
	"refresh_token" text,
	"token_expires_at" timestamp,
	"scopes" text[],
	"metadata" jsonb,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "runs" (
	"id" text PRIMARY KEY NOT NULL,
	"agent_id" text NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"trigger_type" text NOT NULL,
	"trigger_data" jsonb,
	"status" text NOT NULL,
	"input" jsonb,
	"output" jsonb,
	"trace" jsonb,
	"error" text,
	"tokens_used" jsonb,
	"duration_ms" jsonb,
	"started_at" timestamp,
	"completed_at" timestamp,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "tools" (
	"id" text PRIMARY KEY NOT NULL,
	"provider" text NOT NULL,
	"name" text NOT NULL,
	"display_name" text NOT NULL,
	"description" text NOT NULL,
	"parameters_schema" jsonb NOT NULL,
	"required_scopes" text[],
	"category" text,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "agents" ADD CONSTRAINT "agents_template_id_agent_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."agent_templates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "runs" ADD CONSTRAINT "runs_agent_id_agents_id_fk" FOREIGN KEY ("agent_id") REFERENCES "public"."agents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agents_userId_idx" ON "agents" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "integrations_userId_idx" ON "integrations" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "runs_userId_idx" ON "runs" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "runs_agentId_idx" ON "runs" USING btree ("agent_id");