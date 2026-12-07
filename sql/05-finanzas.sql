-- V2.4. Ejecutar una vez como administrador. No altera las tablas anteriores.
BEGIN;
CREATE TABLE public.finance_items (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
 scope text NOT NULL CHECK (scope IN ('private','shared')),
 kind text NOT NULL CHECK (kind IN ('income','expense','budget','bill','goal')),
 title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
 category text NOT NULL CHECK (category IN ('Vivienda','Alimentación','Transporte','Servicios','Salud','Educación','Ocio','Deudas','Otros','Salario','Otros ingresos')),
 amount bigint NOT NULL CHECK (amount BETWEEN 1 AND 1000000000000),
 saved bigint NOT NULL DEFAULT 0 CHECK (saved BETWEEN 0 AND 1000000000000),
 item_date date,
 notes text NOT NULL DEFAULT '' CHECK (char_length(notes)<=4000),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 revision uuid NOT NULL DEFAULT gen_random_uuid(),
 CHECK (item_date IS NULL OR item_date BETWEEN DATE '1900-01-01' AND DATE '2100-12-31'),
 CHECK (kind='goal' OR item_date IS NOT NULL),
 CHECK (kind='goal' OR saved=0),
 CHECK (kind<>'budget' OR extract(day from item_date)=1),
 CHECK ((kind='income' AND category IN ('Salario','Otros ingresos')) OR (kind<>'income' AND category NOT IN ('Salario','Otros ingresos')))
);
CREATE INDEX finance_owner_idx ON public.finance_items(owner_id);
CREATE INDEX finance_scope_date_idx ON public.finance_items(scope,item_date);
CREATE UNIQUE INDEX finance_private_budget_unique ON public.finance_items(owner_id,category,item_date) WHERE kind='budget' AND scope='private';
CREATE UNIQUE INDEX finance_shared_budget_unique ON public.finance_items(category,item_date) WHERE kind='budget' AND scope='shared';
CREATE FUNCTION public.finance_items_touch() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN NEW.updated_at := now(); NEW.revision := gen_random_uuid(); RETURN NEW; END $$;
CREATE TRIGGER finance_items_touch BEFORE UPDATE ON public.finance_items FOR EACH ROW EXECUTE FUNCTION public.finance_items_touch();
ALTER TABLE public.finance_items ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.finance_items FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON public.finance_items TO authenticated;
GRANT INSERT (scope,kind,title,category,amount,saved,item_date,notes), UPDATE (title,category,amount,saved,item_date,notes) ON public.finance_items TO authenticated;
CREATE POLICY finance_read ON public.finance_items FOR SELECT TO authenticated USING (
 (scope='private' AND owner_id=(SELECT auth.uid())) OR (scope='shared' AND EXISTS (SELECT 1 FROM public.couple_members m WHERE m.user_id=(SELECT auth.uid())))
);
CREATE POLICY finance_create ON public.finance_items FOR INSERT TO authenticated WITH CHECK (
 owner_id=(SELECT auth.uid()) AND (scope='private' OR (scope='shared' AND EXISTS (SELECT 1 FROM public.couple_members m WHERE m.user_id=(SELECT auth.uid()))))
);
CREATE POLICY finance_update ON public.finance_items FOR UPDATE TO authenticated USING (
 (scope='private' AND owner_id=(SELECT auth.uid())) OR (scope='shared' AND EXISTS (SELECT 1 FROM public.couple_members m WHERE m.user_id=(SELECT auth.uid())))
) WITH CHECK (
 (scope='private' AND owner_id=(SELECT auth.uid())) OR (scope='shared' AND EXISTS (SELECT 1 FROM public.couple_members m WHERE m.user_id=(SELECT auth.uid())))
);
CREATE POLICY finance_delete ON public.finance_items FOR DELETE TO authenticated USING (
 (scope='private' AND owner_id=(SELECT auth.uid())) OR (scope='shared' AND EXISTS (SELECT 1 FROM public.couple_members m WHERE m.user_id=(SELECT auth.uid())))
);
COMMIT;
SELECT relname AS tabla, relrowsecurity AS rls_activo FROM pg_class WHERE oid='public.finance_items'::regclass;
