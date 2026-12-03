-- StockMaster Pro — Initial Database Schema
-- Migration: 0001_initial_schema.sql

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enum for user roles
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('admin', 'manager', 'stock_clerk', 'employee');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Enum for movement types
DO $$ BEGIN
  CREATE TYPE movement_type AS ENUM ('entry', 'exit');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 1. Profiles table (linked to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL CHECK (char_length(trim(nome)) >= 2),
  email TEXT NOT NULL UNIQUE,
  role user_role NOT NULL DEFAULT 'employee',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Categories table
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome TEXT NOT NULL UNIQUE CHECK (char_length(trim(nome)) >= 2),
  descricao TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Products table
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome TEXT NOT NULL CHECK (char_length(trim(nome)) >= 2),
  sku TEXT NOT NULL UNIQUE CHECK (char_length(trim(sku)) >= 2),
  descricao TEXT,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  minimum_stock INTEGER NOT NULL DEFAULT 5 CHECK (minimum_stock >= 0),
  unit_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (unit_price >= 0),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Movements table
CREATE TABLE IF NOT EXISTS public.movements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  type movement_type NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  notes TEXT,
  idempotency_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_products_sku ON public.products(sku);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_active ON public.products(active);
CREATE INDEX IF NOT EXISTS idx_movements_product_id ON public.movements(product_id);
CREATE INDEX IF NOT EXISTS idx_movements_user_id ON public.movements(user_id);
CREATE INDEX IF NOT EXISTS idx_movements_created_at ON public.movements(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_movements_type ON public.movements(type);

-- Trigger to automatically update updated_at on products
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_products_updated ON public.products;
CREATE TRIGGER on_products_updated
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Trigger to automatically create profile on auth.users signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, nome, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nome', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'employee')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Atomic, transactional function to register stock movements
-- Prevents race conditions, negative stock, invalid products, and duplicate requests
CREATE OR REPLACE FUNCTION public.register_stock_movement(
  p_product_id UUID,
  p_type movement_type,
  p_quantity INTEGER,
  p_notes TEXT DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS public.movements AS $$
DECLARE
  v_user_id UUID;
  v_user_role user_role;
  v_product public.products%ROWTYPE;
  v_existing_movement public.movements%ROWTYPE;
  v_new_movement public.movements%ROWTYPE;
  v_new_quantity INTEGER;
BEGIN
  -- 1. Verify authenticated user
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado.';
  END IF;

  -- 2. Verify user role permission (only admin or stock_clerk can register movements)
  SELECT role INTO v_user_role FROM public.profiles WHERE id = v_user_id;
  IF v_user_role IS NULL OR v_user_role NOT IN ('admin', 'stock_clerk') THEN
    RAISE EXCEPTION 'Permissão negada: apenas Administradores e Estoquistas podem registrar movimentações.';
  END IF;

  -- 3. Check idempotency key to prevent duplicate requests
  IF p_idempotency_key IS NOT NULL THEN
    SELECT * INTO v_existing_movement
    FROM public.movements
    WHERE idempotency_key = p_idempotency_key;

    IF FOUND THEN
      RETURN v_existing_movement;
    END IF;
  END IF;

  -- 4. Validate quantity
  IF p_quantity IS NULL OR p_quantity <= 0 THEN
    RAISE EXCEPTION 'A quantidade deve ser maior que zero.';
  END IF;

  -- 5. Lock product row for update to ensure atomic consistency
  SELECT * INTO v_product
  FROM public.products
  WHERE id = p_product_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Produto não encontrado.';
  END IF;

  IF NOT v_product.active THEN
    RAISE EXCEPTION 'Não é possível movimentar um produto inativo.';
  END IF;

  -- 6. Calculate new quantity and validate stock availability for exits
  IF p_type = 'entry' THEN
    v_new_quantity := v_product.quantity + p_quantity;
  ELSIF p_type = 'exit' THEN
    IF v_product.quantity < p_quantity THEN
      RAISE EXCEPTION 'Estoque insuficiente. Disponível: %, Solicitado: %.', v_product.quantity, p_quantity;
    END IF;
    v_new_quantity := v_product.quantity - p_quantity;
  ELSE
    RAISE EXCEPTION 'Tipo de movimentação inválido.';
  END IF;

  -- 7. Update product quantity
  UPDATE public.products
  SET quantity = v_new_quantity
  WHERE id = p_product_id;

  -- 8. Insert movement record
  INSERT INTO public.movements (product_id, user_id, type, quantity, notes, idempotency_key)
  VALUES (p_product_id, v_user_id, p_type, p_quantity, NULLIF(trim(p_notes), ''), p_idempotency_key)
  RETURNING * INTO v_new_movement;

  RETURN v_new_movement;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
