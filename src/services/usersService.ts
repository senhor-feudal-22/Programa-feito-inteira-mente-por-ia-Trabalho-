import { supabase } from '@/lib/supabase';
import { Profile, UserRole } from '@/types/database';

export const usersService = {
  async list() {
    const { data, error } = await supabase
      .from('perfis')
      .select('*')
      .order('nome', { ascending: true });

    if (error) throw new Error(error.message);
    return (data ?? []) as Profile[];
  },

  async updateRole(userId: string, papel: UserRole) {
    const { data, error } = await supabase
      .from('perfis')
      .update({ papel })
      .eq('id', userId)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return data as Profile;
  },

  async updateName(userId: string, nome: string) {
    const { data, error } = await supabase
      .from('perfis')
      .update({ nome: nome.trim() })
      .eq('id', userId)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return data as Profile;
  },
};
