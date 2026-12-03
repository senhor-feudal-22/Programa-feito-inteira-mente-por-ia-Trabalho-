import { supabase } from '@/lib/supabase';
import { Category } from '@/types/database';

export const categoriesService = {
  async list() {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('nome', { ascending: true });

    if (error) throw new Error(error.message);
    return (data ?? []) as Category[];
  },

  async create(nome: string, descricao?: string) {
    const { data, error } = await supabase
      .from('categories')
      .insert({ nome: nome.trim(), descricao: descricao?.trim() || null })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Já existe uma categoria com este nome.');
      }
      throw new Error(error.message);
    }
    return data as Category;
  },
};
