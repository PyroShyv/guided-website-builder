-- Meu Cantinho v1.1: Hábitos e Favoritos
-- Rode uma vez no editor SQL do backend (ou peça ao Lovable para aplicar este arquivo).
-- Segue o padrão do MVP: user_id -> profiles(id), RLS por dono, set_updated_at().

-- ===== HÁBITOS =====
CREATE TABLE public.habits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.habits TO authenticated;
GRANT ALL ON public.habits TO service_role;
ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dono gerencia seus habitos" ON public.habits FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE INDEX habits_user_created_idx ON public.habits (user_id, created_at DESC);
CREATE TRIGGER habits_updated_at BEFORE UPDATE ON public.habits
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Um registro por hábito e por dia. A chave composta impede apontar para hábito de outra pessoa.
CREATE TABLE public.habit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  habit_id uuid NOT NULL,
  completed_at date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (habit_id, completed_at),
  FOREIGN KEY (habit_id, user_id) REFERENCES public.habits (id, user_id) ON DELETE CASCADE
);
GRANT SELECT, INSERT, DELETE ON public.habit_logs TO authenticated;
GRANT ALL ON public.habit_logs TO service_role;
ALTER TABLE public.habit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dono gerencia seus registros de habitos" ON public.habit_logs FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE INDEX habit_logs_user_date_idx ON public.habit_logs (user_id, completed_at DESC);

-- ===== FAVORITOS =====
-- Para "link", o endereço fica em content. Para "imagem", o caminho do arquivo fica em image_path
-- (bucket privado; o app gera links temporários).
CREATE TABLE public.favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text NOT NULL DEFAULT '',
  type text NOT NULL DEFAULT 'frase' CHECK (type IN ('frase', 'imagem', 'link', 'inspiracao', 'ideia')),
  image_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.favorites TO authenticated;
GRANT ALL ON public.favorites TO service_role;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dono gerencia seus favoritos" ON public.favorites FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE INDEX favorites_user_type_idx ON public.favorites (user_id, type, created_at DESC);
CREATE TRIGGER favorites_updated_at BEFORE UPDATE ON public.favorites
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ===== DIÁRIO COM FOTO =====
-- Caminho do arquivo no bucket privado (o app gera links temporários).
ALTER TABLE public.diary_entries ADD COLUMN IF NOT EXISTS image_path text;
