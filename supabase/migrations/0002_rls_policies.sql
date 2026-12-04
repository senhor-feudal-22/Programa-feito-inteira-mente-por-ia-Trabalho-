-- StockMaster Pro — Políticas de Segurança em Nível de Linha (RLS)
-- Migração: 0002_rls_policies.sql

-- Função auxiliar para obter o papel do usuário atual
CREATE OR REPLACE FUNCTION public.obter_meu_papel()
RETURNS papel_usuario AS $$
  SELECT papel FROM public.perfis WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Cria o perfil padrão para contas Auth existentes antes do trigger da migração 0001.
INSERT INTO public.perfis (id, nome, email, papel)
SELECT
  u.id,
  CASE
    WHEN char_length(trim(COALESCE(u.raw_user_meta_data->>'nome', ''))) >= 2
      THEN trim(u.raw_user_meta_data->>'nome')
    WHEN char_length(split_part(u.email, '@', 1)) >= 2
      THEN split_part(u.email, '@', 1)
    ELSE 'Usuário'
  END,
  u.email,
  'funcionario'::papel_usuario
FROM auth.users AS u
WHERE u.email IS NOT NULL
ON CONFLICT (id) DO NOTHING;

-- Habilitar RLS em todas as tabelas
ALTER TABLE public.perfis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.produtos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movimentacoes ENABLE ROW LEVEL SECURITY;

-- Conceder privilégios à API autenticada; as policies RLS abaixo limitam as linhas.
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT USAGE ON TYPE public.papel_usuario, public.tipo_movimentacao TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.perfis TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.categorias, public.produtos TO authenticated;
GRANT SELECT ON TABLE public.movimentacoes TO authenticated;
GRANT EXECUTE ON FUNCTION public.obter_meu_papel() TO authenticated;
GRANT EXECUTE ON FUNCTION public.registrar_movimentacao_estoque(
  UUID,
  public.tipo_movimentacao,
  INTEGER,
  TEXT,
  TEXT
) TO authenticated;

-- Permite reaplicar esta migração sem falhar quando as políticas já existem.
DROP POLICY IF EXISTS "perfis_select_politica" ON public.perfis;
DROP POLICY IF EXISTS "perfis_update_politica" ON public.perfis;
DROP POLICY IF EXISTS "categorias_select_politica" ON public.categorias;
DROP POLICY IF EXISTS "categorias_insert_politica" ON public.categorias;
DROP POLICY IF EXISTS "categorias_update_politica" ON public.categorias;
DROP POLICY IF EXISTS "categorias_delete_politica" ON public.categorias;
DROP POLICY IF EXISTS "produtos_select_politica" ON public.produtos;
DROP POLICY IF EXISTS "produtos_insert_politica" ON public.produtos;
DROP POLICY IF EXISTS "produtos_update_politica" ON public.produtos;
DROP POLICY IF EXISTS "produtos_delete_politica" ON public.produtos;
DROP POLICY IF EXISTS "movimentacoes_select_politica" ON public.movimentacoes;

-- ==========================================
-- POLÍTICAS DE PERFIS
-- ==========================================
-- Usuários podem ver o próprio perfil; Administradores e Gerentes podem ver todos os perfis
CREATE POLICY "perfis_select_politica" ON public.perfis
  FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR public.obter_meu_papel() IN ('admin', 'gerente')
  );

-- Apenas Administradores podem atualizar papéis/perfis (ou usuários podem atualizar o próprio nome)
CREATE POLICY "perfis_update_politica" ON public.perfis
  FOR UPDATE TO authenticated
  USING (
    id = auth.uid()
    OR public.obter_meu_papel() = 'admin'
  )
  WITH CHECK (
    CASE
      WHEN public.obter_meu_papel() = 'admin' THEN TRUE
      ELSE id = auth.uid() AND papel = (SELECT papel FROM public.perfis WHERE id = auth.uid())
    END
  );

-- ==========================================
-- POLÍTICAS DE CATEGORIAS
-- ==========================================
-- Todos os usuários autenticados podem visualizar categorias
CREATE POLICY "categorias_select_politica" ON public.categorias
  FOR SELECT TO authenticated
  USING (TRUE);

-- Administradores e Estoquistas podem inserir/atualizar categorias
CREATE POLICY "categorias_insert_politica" ON public.categorias
  FOR INSERT TO authenticated
  WITH CHECK (public.obter_meu_papel() IN ('admin', 'estoquista'));

CREATE POLICY "categorias_update_politica" ON public.categorias
  FOR UPDATE TO authenticated
  USING (public.obter_meu_papel() IN ('admin', 'estoquista'))
  WITH CHECK (public.obter_meu_papel() IN ('admin', 'estoquista'));

CREATE POLICY "categorias_delete_politica" ON public.categorias
  FOR DELETE TO authenticated
  USING (public.obter_meu_papel() = 'admin');

-- ==========================================
-- POLÍTICAS DE PRODUTOS
-- ==========================================
-- Todos os usuários autenticados podem visualizar produtos
CREATE POLICY "produtos_select_politica" ON public.produtos
  FOR SELECT TO authenticated
  USING (TRUE);

-- Administradores e Estoquistas podem criar produtos
CREATE POLICY "produtos_insert_politica" ON public.produtos
  FOR INSERT TO authenticated
  WITH CHECK (public.obter_meu_papel() IN ('admin', 'estoquista'));

-- Administradores e Estoquistas podem atualizar produtos
CREATE POLICY "produtos_update_politica" ON public.produtos
  FOR UPDATE TO authenticated
  USING (public.obter_meu_papel() IN ('admin', 'estoquista'))
  WITH CHECK (public.obter_meu_papel() IN ('admin', 'estoquista'));

-- Apenas Administradores podem excluir produtos (normalmente produtos são desativados via ativo=false)
CREATE POLICY "produtos_delete_politica" ON public.produtos
  FOR DELETE TO authenticated
  USING (public.obter_meu_papel() = 'admin');

-- ==========================================
-- POLÍTICAS DE MOVIMENTAÇÕES
-- ==========================================
-- Todos os usuários autenticados podem visualizar movimentações
CREATE POLICY "movimentacoes_select_politica" ON public.movimentacoes
  FOR SELECT TO authenticated
  USING (TRUE);

-- INSERT/UPDATE/DELETE direto em movimentações é bloqueado para clientes comuns;
-- As movimentações devem ser criadas através da RPC transacional `registrar_movimentacao_estoque`,
-- que executa como SECURITY DEFINER e valida papéis, estoque e idempotência.
