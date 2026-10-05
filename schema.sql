-- ============================================================
-- SCRIPT SQL PARA SUPABASE
-- Tabelas: usuario, projetos, arquivo_do_projeto
-- Com chaves estrangeiras, ON DELETE CASCADE, índices e RLS
-- ============================================================

-- 1. Tabela: usuario (Vinculada ao auth.users do Supabase Auth - Sem coluna de senha)
CREATE TABLE IF NOT EXISTS public.usuario (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  nome_do_usuario TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  data_da_criacao TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tabela: projetos
CREATE TABLE IF NOT EXISTS public.projetos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_do_usuario UUID NOT NULL REFERENCES public.usuario(id) ON DELETE CASCADE ON UPDATE CASCADE,
  nome_do_projeto TEXT NOT NULL,
  descricao TEXT DEFAULT '',
  data_da_criacao TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Tabela: arquivo_do_projeto
CREATE TABLE IF NOT EXISTS public.arquivo_do_projeto (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_do_projeto UUID NOT NULL REFERENCES public.projetos(id) ON DELETE CASCADE ON UPDATE CASCADE,
  nome_do_arquivo TEXT NOT NULL,
  tipo_de_linguagem TEXT NOT NULL DEFAULT 'plain',
  conteudo_do_codigo TEXT DEFAULT '',
  data_da_criacao TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ÍNDICES PARA MELHOR DESEMPENHO EM CONSULTAS E BUSCAS
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_projetos_id_do_usuario ON public.projetos(id_do_usuario);
CREATE INDEX IF NOT EXISTS idx_arquivo_id_do_projeto ON public.arquivo_do_projeto(id_do_projeto);

-- ============================================================
-- POLÍTICAS DE SEGURANÇA (RLS - ROW LEVEL SECURITY)
-- Permite leitura, inserção, atualização e exclusão
-- ============================================================

-- Habilitar RLS em todas as tabelas
ALTER TABLE public.usuario ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projetos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.arquivo_do_projeto ENABLE ROW LEVEL SECURITY;

-- Políticas para a tabela usuario
CREATE POLICY "Permitir leitura pública de usuarios" ON public.usuario
  FOR SELECT USING (true);

CREATE POLICY "Permitir inserção de usuario" ON public.usuario
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Permitir atualização de usuario" ON public.usuario
  FOR UPDATE USING (true);

CREATE POLICY "Permitir exclusão de usuario" ON public.usuario
  FOR DELETE USING (true);

-- Políticas para a tabela projetos
CREATE POLICY "Permitir leitura pública de projetos" ON public.projetos
  FOR SELECT USING (true);

CREATE POLICY "Permitir inserção de projetos" ON public.projetos
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Permitir atualização de projetos" ON public.projetos
  FOR UPDATE USING (true);

CREATE POLICY "Permitir exclusão de projetos" ON public.projetos
  FOR DELETE USING (true);

-- Políticas para a tabela arquivo_do_projeto
CREATE POLICY "Permitir leitura pública de arquivos" ON public.arquivo_do_projeto
  FOR SELECT USING (true);

CREATE POLICY "Permitir inserção de arquivos" ON public.arquivo_do_projeto
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Permitir atualização de arquivos" ON public.arquivo_do_projeto
  FOR UPDATE USING (true);

CREATE POLICY "Permitir exclusão de arquivos" ON public.arquivo_do_projeto
  FOR DELETE USING (true);
