CREATE EXTENSION IF NOT EXISTS unaccent;
--> statement-breakpoint
-- Joins an array into a text without accents. PostgreSQL marks unaccent() and
-- array_to_string() as STABLE, but a generated column requires IMMUTABLE. With
-- the dictionary fixed and text[] inputs, the result never changes.
CREATE FUNCTION search_text(input text[]) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE
AS $$ SELECT public.unaccent('public.unaccent'::regdictionary, array_to_string(input, ' ')) $$;
