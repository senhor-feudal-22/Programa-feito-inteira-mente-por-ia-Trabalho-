export { cn } from "cn";

export function getStockStatus(quantity: number, minQuantity: number): 'out' | 'low' | 'normal' {
  if (quantity <= 0) return 'out';
  if (quantity <= minQuantity) return 'low';
  return 'normal';
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(date));
}

export function formatDateTime(date: string | Date): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
}

export function exportToCsv(filename: string, headersOrRows: string[] | Record<string, unknown>[], maybeRows?: unknown[][]): void {
  let csvContent = '';
  if (Array.isArray(maybeRows) && Array.isArray(headersOrRows)) {
    const headers = headersOrRows as string[];
    csvContent = [
      headers.join(','),
      ...maybeRows.map((row) =>
        row.map((val) => `"${String(val ?? '').replace(/"/g, '""')}"`).join(',')
      ),
    ].join('\n');
  } else {
    const rows = headersOrRows as Record<string, unknown>[];
    if (!rows.length) return;
    const headers = Object.keys(rows[0]);
    csvContent = [
      headers.join(','),
      ...rows.map((row) =>
        headers.map((h) => `"${String(row[h] ?? '').replace(/"/g, '""')}"`).join(',')
      ),
    ].join('\n');
  }

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
