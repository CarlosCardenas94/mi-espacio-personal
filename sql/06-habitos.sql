-- V3.0: datos privados, independientes de las tablas anteriores.
BEGIN;
CREATE TABLE public.habits (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
 title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 160),
 category text NOT NULL CHECK (category IN ('Estudio','Salud','Lectura','Trabajo','Personal','Otro')),
 unit text NOT NULL CHECK (unit IN ('minutos','páginas','sesiones','veces')),
 target integer NOT NULL CHECK (target BETWEEN 1 AND 100000),
 weekdays smallint[] NOT NULL CHECK (cardinality(weekdays) BETWEEN 1 AND 7 AND weekdays <@ ARRAY[1,2,3,4,5,6,7]::smallint[] AND array_position(weekdays,NULL) IS NULL),
 start_date date NOT NULL CHECK (start_date BETWEEN DATE '1900-01-01' AND DATE '2100-12-31'),
 end_date date CHECK (end_date BETWEEN start_date AND DATE '2100-12-31'),
 logs jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(logs)='object'),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 revision uuid NOT NULL DEFAULT gen_random_uuid()
);
CREATE INDEX habits_owner_idx ON public.habits(owner_id);
CREATE FUNCTION public.habits_touch() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN NEW.updated_at := now(); NEW.revision := gen_random_uuid(); RETURN NEW; END $$;
CREATE TRIGGER habits_touch BEFORE UPDATE ON public.habits FOR EACH ROW EXECUTE FUNCTION public.habits_touch();
ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.habits FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON public.habits TO authenticated;
GRANT INSERT (title,category,unit,target,weekdays,start_date), UPDATE (title,category,end_date,logs) ON public.habits TO authenticated;
CREATE POLICY habits_read ON public.habits FOR SELECT TO authenticated USING (owner_id=(SELECT auth.uid()));
CREATE POLICY habits_create ON public.habits FOR INSERT TO authenticated WITH CHECK (owner_id=(SELECT auth.uid()));
CREATE POLICY habits_update ON public.habits FOR UPDATE TO authenticated USING (owner_id=(SELECT auth.uid())) WITH CHECK (owner_id=(SELECT auth.uid()));
CREATE POLICY habits_delete ON public.habits FOR DELETE TO authenticated USING (owner_id=(SELECT auth.uid()));
COMMIT;
SELECT relname AS tabla, relrowsecurity AS rls_activo FROM pg_class WHERE oid='public.habits'::regclass;
