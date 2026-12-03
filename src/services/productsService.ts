import { supabase } from '@/lib/supabase';
import { Product } from '@/types/database';
import { ProductFormData } from '@/lib/validations';

export const productsService = {
  async list(options?: { includeInactive?: boolean }) {
    let query = supabase
      .from('produtos')
      .select('*, categorias(id, nome)')
      .order('nome', { ascending: true });

    if (!options?.includeInactive) {
      query = query.eq('ativo', true);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as Product[];
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from('produtos')
      .select('*, categorias(id, nome)')
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);
    return data as Product;
  },

  async create(payload: ProductFormData) {
    const { data, error } = await supabase
      .from('produtos')
      .insert({
        nome: payload.nome,
        sku: payload.sku.toUpperCase(),
        descricao: payload.descricao || null,
        categoria_id: payload.category_id || null,
        quantidade: payload.quantity,
        estoque_minimo: payload.minimum_stock,
        preco_unitario: payload.unit_price,
        ativo: payload.active,
      })
      .select('*, categorias(id, nome)')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Já existe um produto cadastrado com este código/SKU.');
      }
      throw new Error(error.message);
    }
    return data as Product;
  },

  async update(id: string, payload: Omit<ProductFormData, 'quantity'>) {
    const { data, error } = await supabase
      .from('produtos')
      .update({
        nome: payload.nome,
        sku: payload.sku.toUpperCase(),
        descricao: payload.descricao || null,
        categoria_id: payload.category_id || null,
        estoque_minimo: payload.minimum_stock,
        preco_unitario: payload.unit_price,
        ativo: payload.active,
      })
      .eq('id', id)
      .select('*, categorias(id, nome)')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Já existe um produto cadastrado com este código/SKU.');
      }
      throw new Error(error.message);
    }
    return data as Product;
  },

  async toggleActive(id: string, ativo: boolean) {
    const { data, error } = await supabase
      .from('produtos')
      .update({ ativo })
      .eq('id', id)
      .select('*, categorias(id, nome)')
      .single();

    if (error) throw new Error(error.message);
    return data as Product;
  },
};
