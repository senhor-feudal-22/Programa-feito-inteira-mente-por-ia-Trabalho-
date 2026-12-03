import { useEffect, useState } from 'react';
import { ArrowDownCircle, ArrowUpCircle, History } from 'lucide-react';
import { movementsService } from '@/services/movementsService';
import { productsService } from '@/services/productsService';
import { Movement, MovementType, Product } from '@/types/database';
import { formatDateTime } from '@/lib/utils';
import { useToast } from '@/contexts/ToastContext';

export function HistoryPage() {
  const { showToast } = useToast();
  const [movements, setMovements] = useState<Movement[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [productFilter, setProductFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState<MovementType | 'all'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadHistory = async () => {
    setLoading(true);
    try {
      const data = await movementsService.list({
        productId: productFilter || undefined,
        type: typeFilter,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setMovements(data);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    productsService
      .list({ includeInactive: true })
      .then(setProducts)
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadHistory();
  }, [productFilter, typeFilter, startDate, endDate]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-slate-900">
          Histórico de Movimentações
        </h1>
        <p className="text-sm text-slate-500">
          Auditoria completa de todas as entradas e saídas registradas no sistema.
        </p>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
            className="input-field"
          >
            <option value="">Todos os produtos</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome} ({p.sku})
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as MovementType | 'all')}
            className="input-field"
          >
            <option value="all">Todos os tipos</option>
            <option value="entrada">Somente Entradas</option>
            <option value="saida">Somente Saídas</option>
          </select>

          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="input-field"
            aria-label="Data inicial"
          />

          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="input-field"
            aria-label="Data final"
          />
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <div className="h-7 w-7 animate-spin rounded-full border-4 border-brand border-t-transparent" />
          </div>
        ) : movements.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <History className="h-12 w-12 text-slate-300" />
            <p className="mt-3 text-sm font-medium text-slate-700">
              Nenhuma movimentação encontrada
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Ajuste os filtros ou registre uma nova entrada/saída.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Data e Hora</th>
                  <th className="px-4 py-3">Produto</th>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="px-4 py-3">Quantidade</th>
                  <th className="px-4 py-3">Responsável</th>
                  <th className="px-4 py-3">Observações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {movements.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                      {formatDateTime(m.criado_em)}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {m.produtos?.nome || '—'}{' '}
                      <span className="font-mono text-xs text-slate-400">
                        ({m.produtos?.sku})
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {m.tipo === 'entrada' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                          <ArrowDownCircle className="h-3.5 w-3.5" />
                          Entrada
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                          <ArrowUpCircle className="h-3.5 w-3.5" />
                          Saída
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {m.quantidade}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {m.perfis?.nome || '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {m.observacoes || '—'}
                    </td>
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
