-- StockMaster Pro — Row Level Security (RLS) Policies
-- Migration: 0002_rls_policies.sql

-- Helper function to get current user role
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS user_role AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movements ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- PROFILES POLICIES
-- ==========================================
-- Users can view their own profile; Admins and Managers can view all profiles
CREATE POLICY "profiles_select_policy" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR public.get_my_role() IN ('admin', 'manager')
  );

-- Only Admins can update user roles/profiles (or users can update their own name)
CREATE POLICY "profiles_update_policy" ON public.profiles
  FOR UPDATE TO authenticated
  USING (
    id = auth.uid()
    OR public.get_my_role() = 'admin'
  )
  WITH CHECK (
    CASE
      WHEN public.get_my_role() = 'admin' THEN TRUE
      ELSE id = auth.uid() AND role = (SELECT role FROM public.profiles WHERE id = auth.uid())
    END
  );

-- ==========================================
-- CATEGORIES POLICIES
-- ==========================================
-- All authenticated users can view categories
CREATE POLICY "categories_select_policy" ON public.categories
  FOR SELECT TO authenticated
  USING (TRUE);

-- Admins and Stock Clerks can insert/update categories
CREATE POLICY "categories_insert_policy" ON public.categories
  FOR INSERT TO authenticated
  WITH CHECK (public.get_my_role() IN ('admin', 'stock_clerk'));

CREATE POLICY "categories_update_policy" ON public.categories
  FOR UPDATE TO authenticated
  USING (public.get_my_role() IN ('admin', 'stock_clerk'))
  WITH CHECK (public.get_my_role() IN ('admin', 'stock_clerk'));

CREATE POLICY "categories_delete_policy" ON public.categories
  FOR DELETE TO authenticated
  USING (public.get_my_role() = 'admin');

-- ==========================================
-- PRODUCTS POLICIES
-- ==========================================
-- All authenticated users can view products
CREATE POLICY "products_select_policy" ON public.products
  FOR SELECT TO authenticated
  USING (TRUE);

-- Admins and Stock Clerks can create products
CREATE POLICY "products_insert_policy" ON public.products
  FOR INSERT TO authenticated
  WITH CHECK (public.get_my_role() IN ('admin', 'stock_clerk'));

-- Admins and Stock Clerks can update products
CREATE POLICY "products_update_policy" ON public.products
  FOR UPDATE TO authenticated
  USING (public.get_my_role() IN ('admin', 'stock_clerk'))
  WITH CHECK (public.get_my_role() IN ('admin', 'stock_clerk'));

-- Only Admins can delete products (normally products are deactivated via active=false)
CREATE POLICY "products_delete_policy" ON public.products
  FOR DELETE TO authenticated
  USING (public.get_my_role() = 'admin');

-- ==========================================
-- MOVEMENTS POLICIES
-- ==========================================
-- All authenticated users can view movements
CREATE POLICY "movements_select_policy" ON public.movements
  FOR SELECT TO authenticated
  USING (TRUE);

-- Direct INSERT/UPDATE/DELETE on movements is blocked for regular clients;
-- Movements must be created through the transactional RPC `register_stock_movement`
-- which runs as SECURITY DEFINER and validates roles, stock, and idempotency.
