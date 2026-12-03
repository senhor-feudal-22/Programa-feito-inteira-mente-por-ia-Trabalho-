import { supabase } from '@/lib/supabase';
import { Product } from '@/types/database';
import { ProductFormData } from '@/lib/validations';

export const productsService = {
  async list(options?: { includeInactive?: boolean }) {
    let query = supabase
      .from('products')
      .select('*, categories(id, nome)')
      .order('nome', { ascending: true });

    if (!options?.includeInactive) {
      query = query.eq('active', true);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as Product[];
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from('products')
      .select('*, categories(id, nome)')
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);
    return data as Product;
  },

  async create(payload: ProductFormData) {
    const { data, error } = await supabase
      .from('products')
      .insert({
        nome: payload.nome,
        sku: payload.sku.toUpperCase(),
        descricao: payload.descricao || null,
        category_id: payload.category_id || null,
        quantity: payload.quantity,
        minimum_stock: payload.minimum_stock,
        unit_price: payload.unit_price,
        active: payload.active,
      })
      .select('*, categories(id, nome)')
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
      .from('products')
      .update({
        nome: payload.nome,
        sku: payload.sku.toUpperCase(),
        descricao: payload.descricao || null,
        category_id: payload.category_id || null,
        minimum_stock: payload.minimum_stock,
        unit_price: payload.unit_price,
        active: payload.active,
      })
      .eq('id', id)
      .select('*, categories(id, nome)')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Já existe um produto cadastrado com este código/SKU.');
      }
      throw new Error(error.message);
    }
    return data as Product;
  },

  async toggleActive(id: string, active: boolean) {
    const { data, error } = await supabase
      .from('products')
      .update({ active })
      .eq('id', id)
      .select('*, categories(id, nome)')
      .single();

    if (error) throw new Error(error.message);
    return data as Product;
  },
};
