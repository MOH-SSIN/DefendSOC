BEGIN;

INSERT INTO "channels" ("id", "workspace_id", "name", "type", "updated_at")
SELECT gen_random_uuid()::text, w."id", 'general-ops', 'PUBLIC', CURRENT_TIMESTAMP
FROM "workspaces" w
WHERE NOT EXISTS (
    SELECT 1 FROM "channels" c
    WHERE c."workspace_id" = w."id"
      AND c."name" = 'general-ops'
      AND c."type" = 'PUBLIC'
      AND NOT c."is_private"
);

-- Keep enrollment ready for existing members if their workspace access is restored.
INSERT INTO "channel_members" ("id", "channel_id", "user_id")
SELECT gen_random_uuid()::text, c."id", m."user_id"
FROM "channels" c
JOIN "workspace_members" m ON m."workspace_id" = c."workspace_id"
WHERE c."type" = 'PUBLIC' AND NOT c."is_private"
ON CONFLICT ("channel_id", "user_id") DO NOTHING;

COMMIT;
