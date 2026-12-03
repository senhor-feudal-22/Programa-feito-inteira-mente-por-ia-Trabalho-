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
      .from('movements')
      .select('*, products(id, nome, sku), profiles(id, nome, email)')
      .order('created_at', { ascending: false });

    if (filters?.productId) {
      query = query.eq('product_id', filters.productId);
    }
    if (filters?.type && filters.type !== 'all') {
      query = query.eq('type', filters.type);
    }
    if (filters?.startDate) {
      query = query.gte('created_at', `${filters.startDate}T00:00:00`);
    }
    if (filters?.endDate) {
      query = query.lte('created_at', `${filters.endDate}T23:59:59`);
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
    const { data, error } = await supabase.rpc('register_stock_movement', {
      p_product_id: params.product_id,
      p_type: params.type,
      p_quantity: params.quantity,
      p_notes: params.notes || null,
      p_idempotency_key: params.idempotency_key,
    });

    if (error) throw new Error(error.message);
    return data as Movement;
  },
};
