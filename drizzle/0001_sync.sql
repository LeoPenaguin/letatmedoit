CREATE TABLE "synced_items" (
	"user_id" text NOT NULL,
	"id" text NOT NULL,
	"deleted" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp (3) NOT NULL,
	CONSTRAINT "synced_items_user_id_id_pk" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
ALTER TABLE "synced_items" ADD CONSTRAINT "synced_items_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;