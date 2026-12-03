import { supabase } from '@/lib/supabase';
import { Movement, MovementType } from '@/types/database';

export const movementsService = {
  async list(filters?: {
    productId?: string;
    type?: MovementType | 'all';
    startDate?: string;
    endDate?: string;
  }) {
    let query = supabase
      .from('movimentacoes')
      .select('*, produtos(id, nome, sku), perfis(id, nome, email)')
      .order('criado_em', { ascending: false });

    if (filters?.productId) {
      query = query.eq('produto_id', filters.productId);
    }
    if (filters?.type && filters.type !== 'all') {
      query = query.eq('tipo', filters.type);
    }
    if (filters?.startDate) {
      query = query.gte('criado_em', `${filters.startDate}T00:00:00`);
    }
    if (filters?.endDate) {
      query = query.lte('criado_em', `${filters.endDate}T23:59:59`);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as Movement[];
  },

  async register(params: {
    product_id: string;
    type: MovementType;
    quantity: number;
    notes?: string;
    idempotency_key: string;
  }) {
    const { data, error } = await supabase.rpc('registrar_movimentacao_estoque', {
      p_produto_id: params.product_id,
      p_tipo: params.type,
      p_quantidade: params.quantity,
      p_observacoes: params.notes || null,
      p_chave_idempotencia: params.idempotency_key,
    });

    if (error) throw new Error(error.message);
    return data as Movement;
  },
};
