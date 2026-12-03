import { describe, expect, it } from 'vitest';
import { getStockStatus } from '@/lib/utils';

describe('Stock Status Utilities', () => {
  it('identifies out of stock when quantity is 0', () => {
    expect(getStockStatus(0, 5)).toBe('out');
  });

  it('identifies low stock when quantity is at or below minimum', () => {
    expect(getStockStatus(5, 5)).toBe('low');
    expect(getStockStatus(2, 5)).toBe('low');
  });

  it('identifies normal stock when quantity is above minimum', () => {
    expect(getStockStatus(6, 5)).toBe('normal');
  });
});
