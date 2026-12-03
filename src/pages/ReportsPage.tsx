import { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { productsService } from '@/services/productsService';
import { movementsService } from '@/services/movementsService';
import { Movement, Product } from '@/types/database';
import { exportToCsv, formatCurrency, formatDateTime, getStockStatus } from '@/lib/utils';
import { useToast } from '@/contexts/ToastContext';

type ReportTab = 'products' | 'stock_status' | 'entries' | 'exits' | 'history';

export function ReportsPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<ReportTab>('products');
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([productsService.list({ includeInactive: true }), movementsService.list()])
      .then(([prods, movs]) => {
        setProducts(prods);
        setMovements(movs);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleExportCsv = () => {
    if (tab === 'products' || tab === 'stock_status') {
      const list =
        tab === 'stock_status'
          ? products.filter((p) => p.ativo && getStockStatus(p.quantidade, p.estoque_minimo) !== 'normal')
          : products;

      exportToCsv(
        `stockmaster-${tab}.csv`,
        ['Nome', 'SKU', 'Categoria', 'Quantidade', 'Estoque Mínimo', 'Preço Unitário', 'Status'],
        list.map((p) => [
          p.nome,
          p.sku,
          p.categorias?.nome || 'Sem categoria',
          p.quantidade,
          p.estoque_minimo,
          p.preco_unitario,
          p.ativo ? getStockStatus(p.quantidade, p.estoque_minimo) : 'Inativo',
        ])
      );
    } else {
      const list =
        tab === 'entries'
          ? movements.filter((m) => m.tipo === 'entrada')
          : tab === 'exits'
            ? movements.filter((m) => m.tipo === 'saida')
            : movements;

      exportToCsv(
        `stockmaster-${tab}.csv`,
        ['Data/Hora', 'Produto', 'SKU', 'Tipo', 'Quantidade', 'Responsável', 'Observações'],
        list.map((m) => [
          formatDateTime(m.criado_em),
          m.produtos?.nome || '',
          m.produtos?.sku || '',
          m.tipo === 'entrada' ? 'Entrada' : 'Saída',
          m.quantidade,
          m.perfis?.nome || '',
          m.observacoes || '',
        ])
      );
    }
    showToast('Relatório CSV exportado com sucesso.', 'success');
  };

  const tabs: { id: ReportTab; label: string }[] = [
    { id: 'products', label: 'Produtos Cadastrados' },
    { id: 'stock_status', label: 'Alertas de Estoque' },
    { id: 'entries', label: 'Entradas' },
    { id: 'exits', label: 'Saídas' },
    { id: 'history', label: 'Histórico Completo' },
  ];

  const filteredMovements =
    tab === 'entries'
      ? movements.filter((m) => m.tipo === 'entrada')
      : tab === 'exits'
        ? movements.filter((m) => m.tipo === 'saida')
        : movements;

  const filteredProducts =
    tab === 'stock_status'
      ? products.filter((p) => p.ativo && getStockStatus(p.quantidade, p.estoque_minimo) !== 'normal')
      : products;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">Relatórios</h1>
          <p className="text-sm text-slate-500">
            Consulte e exporte relatórios gerenciais em CSV ou PDF (impressão).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => window.print()} className="btn-secondary">
            <Printer className="h-4 w-4" />
            Imprimir / PDF
          </button>
          <button onClick={handleExportCsv} className="btn-primary">
            <Download className="h-4 w-4" />
            Exportar CSV
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              tab === t.id
                ? 'bg-navy text-white'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <div className="h-7 w-7 animate-spin rounded-full border-4 border-brand border-t-transparent" />
          </div>
        ) : tab === 'products' || tab === 'stock_status' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Produto</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Categoria</th>
                  <th className="px-4 py-3">Qtd</th>
                  <th className="px-4 py-3">Mínimo</th>
                  <th className="px-4 py-3">Preço Unit.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-medium text-slate-900">{p.nome}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{p.sku}</td>
                    <td className="px-4 py-3 text-slate-600">{p.categorias?.nome || '—'}</td>
                    <td className="px-4 py-3 font-semibold">{p.quantidade}</td>
                    <td className="px-4 py-3 text-slate-500">{p.estoque_minimo}</td>
                    <td className="px-4 py-3">{formatCurrency(Number(p.preco_unitario))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Data/Hora</th>
                  <th className="px-4 py-3">Produto</th>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="px-4 py-3">Quantidade</th>
                  <th className="px-4 py-3">Responsável</th>
                  <th className="px-4 py-3">Observações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMovements.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-3 text-slate-600">{formatDateTime(m.criado_em)}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{m.produtos?.nome}</td>
                    <td className="px-4 py-3">{m.tipo === 'entrada' ? 'Entrada' : 'Saída'}</td>
                    <td className="px-4 py-3 font-semibold">{m.quantidade}</td>
                    <td className="px-4 py-3 text-slate-600">{m.perfis?.nome}</td>
                    <td className="px-4 py-3 text-slate-500">{m.observacoes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
