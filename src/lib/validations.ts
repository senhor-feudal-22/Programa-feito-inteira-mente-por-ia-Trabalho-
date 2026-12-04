import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Informe um e-mail válido.'),
  password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres.'),
});

export const productSchema = z.object({
  nome: z.string().trim().min(2, 'O nome deve ter pelo menos 2 caracteres.'),
  sku: z.string().trim().min(2, 'O código/SKU deve ter pelo menos 2 caracteres.'),
  descricao: z.string().trim().optional().nullable(),
  category_id: z.string().uuid('Selecione uma categoria válida.').optional().nullable().or(z.literal('')),
  quantity: z.coerce.number().int('Deve ser um número inteiro.').min(0, 'Quantidade não pode ser negativa.'),
  minimum_stock: z.coerce.number().int('Deve ser um número inteiro.').min(0, 'Estoque mínimo não pode ser negativo.'),
  unit_price: z.coerce.number().min(0, 'Preço unitário não pode ser negativo.'),
  active: z.boolean().default(true),
});

export const movementSchema = z.object({
  product_id: z.string().uuid('Selecione um produto válido.'),
  type: z.enum(['entrada', 'saida']),
  quantity: z.coerce.number().int('Deve ser um número inteiro.').positive('A quantidade deve ser maior que zero.'),
  notes: z.string().trim().max(500, 'Observação muito longa.').optional(),
});

export type LoginFormData = z.infer<typeof loginSchema>;
export type ProductFormData = z.infer<typeof productSchema>;
export type MovementFormData = z.infer<typeof movementSchema>;
