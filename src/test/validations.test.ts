import { describe, expect, it } from 'vitest';
import { loginSchema, movementSchema, productSchema } from '@/lib/validations';

describe('Validations', () => {
  it('validates login credentials', () => {
    expect(loginSchema.safeParse({ email: 'user@empresa.com', password: 'secret123' }).success).toBe(true);
    expect(loginSchema.safeParse({ email: ' user@empresa.com ', password: 'secret123' }).success).toBe(true);
    expect(loginSchema.safeParse({ email: 'invalid-email', password: '123' }).success).toBe(false);
  });

  it('validates product creation fields', () => {
    const valid = productSchema.safeParse({
      nome: 'Teclado Mecânico',
      sku: 'TEC-001',
      quantity: 10,
      minimum_stock: 3,
      unit_price: 250.5,
      active: true,
    });
    expect(valid.success).toBe(true);

    const negativeQty = productSchema.safeParse({
      nome: 'Teclado Mecânico',
      sku: 'TEC-001',
      quantity: -1,
      minimum_stock: 3,
      unit_price: 250.5,
      active: true,
    });
    expect(negativeQty.success).toBe(false);
  });

  it('rejects zero or negative movement quantities', () => {
    const zeroQty = movementSchema.safeParse({
      product_id: '550e8400-e29b-41d4-a716-446655440000',
      type: 'entrada',
      quantity: 0,
    });
    expect(zeroQty.success).toBe(false);

    const negativeQty = movementSchema.safeParse({
      product_id: '550e8400-e29b-41d4-a716-446655440000',
      type: 'saida',
      quantity: -5,
    });
    expect(negativeQty.success).toBe(false);

    const valid = movementSchema.safeParse({
      product_id: '550e8400-e29b-41d4-a716-446655440000',
      type: 'saida',
      quantity: 5,
      notes: 'Saída para setor TI',
    });
    expect(valid.success).toBe(true);
  });
});
