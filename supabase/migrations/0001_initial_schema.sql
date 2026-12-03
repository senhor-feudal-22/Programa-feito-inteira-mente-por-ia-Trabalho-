-- StockMaster Pro — Esquema Inicial do Banco de Dados
-- Migração: 0001_initial_schema.sql

-- Habilitar extensão UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enum para papéis de usuário
DO $$ BEGIN
  CREATE TYPE papel_usuario AS ENUM ('admin', 'gerente', 'estoquista', 'funcionario');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Enum para tipos de movimentação
DO $$ BEGIN
  CREATE TYPE tipo_movimentacao AS ENUM ('entrada', 'saida');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 1. Tabela de perfis (vinculada a auth.users)
CREATE TABLE IF NOT EXISTS public.perfis (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL CHECK (char_length(trim(nome)) >= 2),
  email TEXT NOT NULL UNIQUE,
  papel papel_usuario NOT NULL DEFAULT 'funcionario',
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabela de categorias
CREATE TABLE IF NOT EXISTS public.categorias (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome TEXT NOT NULL UNIQUE CHECK (char_length(trim(nome)) >= 2),
  descricao TEXT,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabela de produtos
CREATE TABLE IF NOT EXISTS public.produtos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome TEXT NOT NULL CHECK (char_length(trim(nome)) >= 2),
  sku TEXT NOT NULL UNIQUE CHECK (char_length(trim(sku)) >= 2),
  descricao TEXT,
  categoria_id UUID REFERENCES public.categorias(id) ON DELETE SET NULL,
  quantidade INTEGER NOT NULL DEFAULT 0 CHECK (quantidade >= 0),
  estoque_minimo INTEGER NOT NULL DEFAULT 5 CHECK (estoque_minimo >= 0),
  preco_unitario NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (preco_unitario >= 0),
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tabela de movimentações
CREATE TABLE IF NOT EXISTS public.movimentacoes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  produto_id UUID NOT NULL REFERENCES public.produtos(id) ON DELETE RESTRICT,
  usuario_id UUID NOT NULL REFERENCES public.perfis(id) ON DELETE RESTRICT,
  tipo tipo_movimentacao NOT NULL,
  quantidade INTEGER NOT NULL CHECK (quantidade > 0),
  observacoes TEXT,
  chave_idempotencia TEXT UNIQUE,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices para desempenho
CREATE INDEX IF NOT EXISTS idx_produtos_sku ON public.produtos(sku);
CREATE INDEX IF NOT EXISTS idx_produtos_categoria_id ON public.produtos(categoria_id);
CREATE INDEX IF NOT EXISTS idx_produtos_ativo ON public.produtos(ativo);
CREATE INDEX IF NOT EXISTS idx_movimentacoes_produto_id ON public.movimentacoes(produto_id);
CREATE INDEX IF NOT EXISTS idx_movimentacoes_usuario_id ON public.movimentacoes(usuario_id);
CREATE INDEX IF NOT EXISTS idx_movimentacoes_criado_em ON public.movimentacoes(criado_em DESC);
CREATE INDEX IF NOT EXISTS idx_movimentacoes_tipo ON public.movimentacoes(tipo);

-- Trigger para atualizar atualizado_em automaticamente em produtos
CREATE OR REPLACE FUNCTION public.atualizar_data_modificacao()
RETURNS TRIGGER AS $$
BEGIN
  NEW.atualizado_em = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS ao_atualizar_produtos ON public.produtos;
CREATE TRIGGER ao_atualizar_produtos
  BEFORE UPDATE ON public.produtos
  FOR EACH ROW
  EXECUTE FUNCTION public.atualizar_data_modificacao();

-- Trigger para criar perfil automaticamente ao cadastrar usuário em auth.users
CREATE OR REPLACE FUNCTION public.criar_perfil_novo_usuario()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.perfis (id, nome, email, papel)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nome', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE((NEW.raw_user_meta_data->>'papel')::papel_usuario, 'funcionario')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS ao_criar_usuario_auth ON auth.users;
CREATE TRIGGER ao_criar_usuario_auth
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.criar_perfil_novo_usuario();

-- Função atômica e transacional para registrar movimentações de estoque
-- Evita condições de corrida, estoque negativo, produtos inválidos e requisições duplicadas
CREATE OR REPLACE FUNCTION public.registrar_movimentacao_estoque(
  p_produto_id UUID,
  p_tipo tipo_movimentacao,
  p_quantidade INTEGER,
  p_observacoes TEXT DEFAULT NULL,
  p_chave_idempotencia TEXT DEFAULT NULL
)
RETURNS public.movimentacoes AS $$
DECLARE
  v_usuario_id UUID;
  v_papel_usuario papel_usuario;
  v_produto public.produtos%ROWTYPE;
  v_movimentacao_existente public.movimentacoes%ROWTYPE;
  v_nova_movimentacao public.movimentacoes%ROWTYPE;
  v_nova_quantidade INTEGER;
BEGIN
  -- 1. Verificar usuário autenticado
  v_usuario_id := auth.uid();
  IF v_usuario_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado.';
  END IF;

  -- 2. Verificar permissão do papel (apenas admin ou estoquista podem registrar movimentações)
  SELECT papel INTO v_papel_usuario FROM public.perfis WHERE id = v_usuario_id;
  IF v_papel_usuario IS NULL OR v_papel_usuario NOT IN ('admin', 'estoquista') THEN
    RAISE EXCEPTION 'Permissão negada: apenas Administradores e Estoquistas podem registrar movimentações.';
  END IF;

  -- 3. Verificar chave de idempotência para evitar requisições duplicadas
  IF p_chave_idempotencia IS NOT NULL THEN
    SELECT * INTO v_movimentacao_existente
    FROM public.movimentacoes
    WHERE chave_idempotencia = p_chave_idempotencia;

    IF FOUND THEN
      RETURN v_movimentacao_existente;
    END IF;
  END IF;

  -- 4. Validar quantidade
  IF p_quantidade IS NULL OR p_quantidade <= 0 THEN
    RAISE EXCEPTION 'A quantidade deve ser maior que zero.';
  END IF;

  -- 5. Bloquear linha do produto para atualização garantindo consistência atômica
  SELECT * INTO v_produto
  FROM public.produtos
  WHERE id = p_produto_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Produto não encontrado.';
  END IF;

  IF NOT v_produto.ativo THEN
    RAISE EXCEPTION 'Não é possível movimentar um produto inativo.';
  END IF;

  -- 6. Calcular nova quantidade e validar estoque disponível para saídas
  IF p_tipo = 'entrada' THEN
    v_nova_quantidade := v_produto.quantidade + p_quantidade;
  ELSIF p_tipo = 'saida' THEN
    IF v_produto.quantidade < p_quantidade THEN
      RAISE EXCEPTION 'Estoque insuficiente. Disponível: %, Solicitado: %.', v_produto.quantidade, p_quantidade;
    END IF;
    v_nova_quantidade := v_produto.quantidade - p_quantidade;
  ELSE
    RAISE EXCEPTION 'Tipo de movimentação inválido.';
  END IF;

  -- 7. Atualizar quantidade do produto
  UPDATE public.produtos
  SET quantidade = v_nova_quantidade
  WHERE id = p_produto_id;

  -- 8. Inserir registro de movimentação
  INSERT INTO public.movimentacoes (produto_id, usuario_id, tipo, quantidade, observacoes, chave_idempotencia)
  VALUES (p_produto_id, v_usuario_id, p_tipo, p_quantidade, NULLIF(trim(p_observacoes), ''), p_chave_idempotencia)
  RETURNING * INTO v_nova_movimentacao;

  RETURN v_nova_movimentacao;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
