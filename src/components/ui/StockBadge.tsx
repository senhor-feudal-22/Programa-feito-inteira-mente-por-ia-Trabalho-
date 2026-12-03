import { StockStatus } from '@/types/database';
import { getStockStatus } from '@/lib/utils';

interface StockBadgeProps {
  quantity: number;
  minimumStock: number;
}

const STATUS_CONFIG: Record<StockStatus, { label: string; classes: string }> = {
  normal: {
    label: 'Estoque Normal',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  low: {
    label: 'Estoque Baixo',
    classes: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  out: {
    label: 'Sem Estoque',
    classes: 'bg-red-50 text-red-700 border-red-200',
  },
};

export function StockBadge({ quantity, minimumStock }: StockBadgeProps) {
  const status = getStockStatus(quantity, minimumStock);
  const config = STATUS_CONFIG[status];

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${config.classes}`}
    >
      {config.label}
    </span>
  );
}
