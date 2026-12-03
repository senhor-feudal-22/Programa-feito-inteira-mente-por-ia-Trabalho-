import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Boxes,
  DollarSign,
  AlertTriangle,
  XCircle,
  ArrowDownCircle,
  ArrowUpCircle,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { productsService } from '@/services/productsService';
import { movementsService } from '@/services/movementsService';
import { Movement, Product } from '@/types/database';
import { formatCurrency, getStockStatus } from '@/lib/utils';
import { StockBadge } from '@/components/ui/StockBadge';

const CHART_COLORS = ['#2563EB', '#16A36A', '#101D35', '#F59E0B', '#64748B'];

export function DashboardPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([productsService.list({ includeInactive: false }), movementsService.list()])
      .then(([prods, movs]) => {
        setProducts(prods);
        setMovements(movs);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const metrics = useMemo(() => {
    const totalProducts = products.length;
    const totalUnits = products.reduce((acc, p) => acc + p.quantidade, 0);
    const estimatedValue = products.reduce(
      (acc, p) => acc + p.quantidade * Number(p.preco_unitario),
      0
    );
    const lowStockCount = products.filter(
      (p) => getStockStatus(p.quantidade, p.estoque_minimo) === 'low'
    ).length;
    const outOfStockCount = products.filter(
      (p) => getStockStatus(p.quantidade, p.estoque_minimo) === 'out'
    ).length;
    const totalEntries = movements
      .filter((m) => m.tipo === 'entrada')
      .reduce((acc, m) => acc + m.quantidade, 0);
    const totalExits = movements
      .filter((m) => m.tipo === 'saida')
      .reduce((acc, m) => acc + m.quantidade, 0);

    return {
      totalProducts,
      totalUnits,
      estimatedValue,
      lowStockCount,
      outOfStockCount,
      totalEntries,
      totalExits,
    };
  }, [products, movements]);

  const alertProducts = useMemo(
    () =>
      products
        .filter((p) => getStockStatus(p.quantidade, p.estoque_minimo) !== 'normal')
        .sort((a, b) => a.quantidade - b.quantidade),
    [products]
  );

  // Chart 1: Entries vs Exits by date (last 7 days with activity)
  const movementsByDate = useMemo(() => {
    const map = new Map<string, { date: string; entradas: number; saidas: number }>();
    movements.forEach((m) => {
      const dateKey = new Date(m.criado_em).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
      });
      const current = map.get(dateKey) ?? { date: dateKey, entradas: 0, saidas: 0 };
      if (m.tipo === 'entrada') current.entradas += m.quantidade;
      else current.saidas += m.quantidade;
      map.set(dateKey, current);
    });
    return Array.from(map.values()).slice(0, 7).reverse();
  }, [movements]);

  // Chart 2: Top moved products
  const topMovedProducts = useMemo(() => {
    const map = new Map<string, { name: string; total: number }>();
    movements.forEach((m) => {
      const name = m.produtos?.nome || 'Produto';
      const current = map.get(m.produto_id) ?? { name, total: 0 };
      current.total += m.quantidade;
      map.set(m.produto_id, current);
    });
    return Array.from(map.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  }, [movements]);

  // Chart 3: Distribution by category
  const categoryDistribution = useMemo(() => {
    const map = new Map<string, number>();
    products.forEach((p) => {
      const cat = p.categorias?.nome || 'Sem Categoria';
      map.set(cat, (map.get(cat) ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [products]);

  // Chart 4: Overall stock status
  const stockStatusDistribution = useMemo(() => {
    let normal = 0;
    let low = 0;
    let out = 0;
    products.forEach((p) => {
      const st = getStockStatus(p.quantidade, p.estoque_minimo);
      if (st === 'normal') normal++;
      else if (st === 'low') low++;
      else out++;
    });
    return [
      { name: 'Normal', value: normal, color: '#16A36A' },
      { name: 'Estoque Baixo', value: low, color: '#F59E0B' },
      { name: 'Sem Estoque', value: out, color: '#DC2626' },
    ].filter((item) => item.value > 0);
  }, [products]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        Erro ao carregar dados do dashboard: {error}
      </div>
    );
  }

  const kpis = [
    {
      label: 'Total de Produtos',
      value: metrics.totalProducts,
      icon: Package,
      color: 'text-brand bg-brand-light',
    },
    {
      label: 'Unidades em Estoque',
      value: metrics.totalUnits,
      icon: Boxes,
      color: 'text-navy bg-navy-50',
    },
    {
      label: 'Valor Estimado',
      value: formatCurrency(metrics.estimatedValue),
      icon: DollarSign,
      color: 'text-success bg-success-light',
    },
    {
      label: 'Estoque Baixo',
      value: metrics.lowStockCount,
      icon: AlertTriangle,
      color: 'text-amber-600 bg-amber-50',
    },
    {
      label: 'Sem Estoque',
      value: metrics.outOfStockCount,
      icon: XCircle,
      color: 'text-red-600 bg-red-50',
    },
    {
      label: 'Total de Entradas',
      value: metrics.totalEntries,
      icon: ArrowDownCircle,
      color: 'text-success bg-success-light',
    },
    {
      label: 'Total de Saídas',
      value: metrics.totalExits,
      icon: ArrowUpCircle,
      color: 'text-brand bg-brand-light',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-500">
          Visão geral do estoque, movimentações e alertas inteligentes.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="card p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  {kpi.label}
                </span>
                <div className={`rounded-lg p-2 ${kpi.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-heading text-2xl font-bold text-slate-900">
                {kpi.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Intelligent Alerts */}
      {alertProducts.length > 0 && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 bg-amber-50/60 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              <h2 className="font-heading text-base font-semibold text-slate-900">
                Alertas Inteligentes de Estoque ({alertProducts.length})
              </h2>
            </div>
            <Link
              to="/movimentacoes"
              className="text-xs font-medium text-brand hover:underline"
            >
              Registrar reposição
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Produto</th>
                  <th className="px-5 py-3">SKU</th>
                  <th className="px-5 py-3">Disponível</th>
                  <th className="px-5 py-3">Mínimo</th>
                  <th className="px-5 py-3">Situação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {alertProducts.slice(0, 8).map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-medium text-slate-900">{p.nome}</td>
                    <td className="px-5 py-3 text-slate-500">{p.sku}</td>
                    <td className="px-5 py-3 font-semibold text-slate-900">{p.quantidade}</td>
                    <td className="px-5 py-3 text-slate-500">{p.estoque_minimo}</td>
                    <td className="px-5 py-3">
                      <StockBadge quantity={p.quantidade} minimumStock={p.estoque_minimo} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="font-heading text-base font-semibold text-slate-900">
            Entradas vs. Saídas por Período
          </h3>
          <div className="mt-4 h-64">
            {movementsByDate.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                Nenhuma movimentação registrada ainda.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={movementsByDate}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="entradas" name="Entradas" fill="#16A36A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="saidas" name="Saídas" fill="#2563EB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card p-5">
          <h3 className="font-heading text-base font-semibold text-slate-900">
            Produtos com Maior Movimentação
          </h3>
          <div className="mt-4 h-64">
            {topMovedProducts.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                Nenhuma movimentação registrada ainda.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topMovedProducts} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis dataKey="name" type="category" width={110} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="total" name="Unidades" fill="#101D35" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card p-5">
          <h3 className="font-heading text-base font-semibold text-slate-900">
            Distribuição por Categoria
          </h3>
          <div className="mt-4 h-64">
            {categoryDistribution.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                Nenhum produto cadastrado.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label
                  >
                    {categoryDistribution.map((_, index) => (
                      <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card p-5">
          <h3 className="font-heading text-base font-semibold text-slate-900">
            Situação Geral do Estoque
          </h3>
          <div className="mt-4 h-64">
            {stockStatusDistribution.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                Nenhum produto cadastrado.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stockStatusDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    label
                  >
                    {stockStatusDistribution.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
