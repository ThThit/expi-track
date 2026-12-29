-- Replaces the default category Travel with Sport, for every account (demo accounts too).
-- Data only: no table changes. Safe to run on a database where some accounts already have Sport.

-- 1. Travel that no expense uses becomes Sport, keeping its place in the list.
UPDATE "categories" AS c
SET "name" = 'Sport'
WHERE lower(c."name") = 'travel'
  AND NOT EXISTS (SELECT 1 FROM "expenses" e WHERE e."user_id" = c."user_id" AND e."category_id" = c."id")
  AND NOT EXISTS (SELECT 1 FROM "categories" s WHERE s."user_id" = c."user_id" AND lower(s."name") = 'sport');
--> statement-breakpoint

-- 2. Travel that expenses still use is archived: those expenses keep their label, and new
--    expenses can't pick it (categories in use are archived, never deleted).
UPDATE "categories"
SET "archived" = true
WHERE lower("name") = 'travel';
--> statement-breakpoint

-- 3. Every account that has categories but no Sport yet gets one.
INSERT INTO "categories" ("user_id", "name")
SELECT DISTINCT c."user_id", 'Sport'
FROM "categories" c
WHERE NOT EXISTS (SELECT 1 FROM "categories" s WHERE s."user_id" = c."user_id" AND lower(s."name") = 'sport')
ON CONFLICT DO NOTHING;
