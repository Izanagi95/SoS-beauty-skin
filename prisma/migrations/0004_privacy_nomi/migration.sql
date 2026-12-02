-- I nomi pubblici non devono derivare dall'email (vedi pseudonym in src/lib/security.ts)
UPDATE "profiles"
SET "nome" = 'Utente ' || upper(substr(replace("user_id"::text, '-', ''), 1, 5))
WHERE "email" IS NOT NULL AND "nome" = split_part("email", '@', 1);
