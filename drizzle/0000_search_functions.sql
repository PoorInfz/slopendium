CREATE EXTENSION IF NOT EXISTS unaccent;
--> statement-breakpoint
-- Une un array en un texto sin acentos. PostgreSQL marca unaccent() y
-- array_to_string() como STABLE, pero una columna generada exige IMMUTABLE. Con
-- el diccionario fijado y entradas de tipo text[], el resultado no varía.
CREATE FUNCTION search_text(input text[]) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE
AS $$ SELECT public.unaccent('public.unaccent'::regdictionary, array_to_string(input, ' ')) $$;
