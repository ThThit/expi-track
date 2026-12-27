ALTER TABLE "expenses" DROP CONSTRAINT "expenses_category_id_categories_id_fk";
--> statement-breakpoint
DROP INDEX "categories_user_name_uq";--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_user_id_uq" UNIQUE("user_id","id");--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_user_category_fk" FOREIGN KEY ("user_id","category_id") REFERENCES "public"."categories"("user_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "categories_user_name_uq" ON "categories" USING btree ("user_id",lower("name"));
