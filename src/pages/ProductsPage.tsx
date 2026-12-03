import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Edit2,
  Power,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  PackageOpen,
} from 'lucide-react';
import { productsService } from '@/services/productsService';
import { categoriesService } from '@/services/categoriesService';
import { Category, Product } from '@/types/database';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { permissions } from '@/lib/permissions';
import { formatCurrency, getStockStatus } from '@/lib/utils';
import { StockBadge } from '@/components/ui/StockBadge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

const PAGE_SIZE = 10;

export function ProductsPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const canManage = permissions.canManageProducts(profile?.papel);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('active');
  const [sortField, setSortField] = useState<'nome' | 'quantity' | 'unit_price'>('nome');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);

  const [confirmTarget, setConfirmTarget] = useState<Product | null>(null);
  const [toggling, setToggling] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [prods, cats] = await Promise.all([
        productsService.list({ includeInactive: true }),
        categoriesService.list(),
      ]);
      setProducts(prods);
      setCategories(cats);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim().toLowerCase());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (statusFilter === 'active' && !p.ativo) return false;
        if (statusFilter === 'inactive' && p.ativo) return false;
        if (statusFilter === 'low' && getStockStatus(p.quantidade, p.estoque_minimo) !== 'low')
          return false;
        if (statusFilter === 'out' && getStockStatus(p.quantidade, p.estoque_minimo) !== 'out')
          return false;
        if (categoryFilter !== 'all' && p.categoria_id !== categoryFilter) return false;
        if (debouncedSearch) {
          const matchName = p.nome.toLowerCase().includes(debouncedSearch);
          const matchSku = p.sku.toLowerCase().includes(debouncedSearch);
          if (!matchName && !matchSku) return false;
        }
        return true;
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortField === 'nome') cmp = a.nome.localeCompare(b.nome);
        else if (sortField === 'quantity') cmp = a.quantidade - b.quantidade;
        else cmp = Number(a.preco_unitario) - Number(b.preco_unitario);
        return sortAsc ? cmp : -cmp;
      });
  }, [products, statusFilter, categoryFilter, debouncedSearch, sortField, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const paginatedProducts = filteredProducts.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  const handleSort = (field: 'nome' | 'quantity' | 'unit_price') => {
    if (sortField === field) setSortAsc(!sortAsc);
    else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const handleToggleActive = async () => {
    if (!confirmTarget) return;
    setToggling(true);
    try {
      await productsService.toggleActive(confirmTarget.id, !confirmTarget.ativo);
      showToast(
        confirmTarget.ativo
          ? 'Produto desativado com sucesso.'
          : 'Produto reativado com sucesso.',
        'success'
      );
      setConfirmTarget(null);
      await loadData();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setToggling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">Produtos</h1>
          <p className="text-sm text-slate-500">
            Consulte, pesquise e gerencie o catálogo de produtos do estoque.
          </p>
        </div>
        {canManage && (
          <Link to="/produtos/novo" className="btn-primary">
            <Plus className="h-4 w-4" />
            Novo Produto
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Pesquisar por nome ou código/SKU..."
              className="input-field pl-9"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="input-field"
          >
            <option value="all">Todas as categorias</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.nome}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="input-field"
          >
            <option value="active">Somente ativos</option>
            <option value="inactive">Inativos</option>
            <option value="low">Estoque baixo</option>
            <option value="out">Sem estoque</option>
            <option value="all">Todos</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <div className="h-7 w-7 animate-spin rounded-full border-4 border-brand border-t-transparent" />
          </div>
        ) : paginatedProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <PackageOpen className="h-12 w-12 text-slate-300" />
            <p className="mt-3 text-sm font-medium text-slate-700">
              Nenhum produto encontrado
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Tente ajustar os filtros ou cadastre um novo produto.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">
                    <button
                      onClick={() => handleSort('nome')}
                      className="inline-flex items-center gap-1 hover:text-slate-800"
                    >
                      Produto <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Categoria</th>
                  <th className="px-4 py-3">
                    <button
                      onClick={() => handleSort('quantity')}
                      className="inline-flex items-center gap-1 hover:text-slate-800"
                    >
                      Qtd <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button
                      onClick={() => handleSort('unit_price')}
                      className="inline-flex items-center gap-1 hover:text-slate-800"
                    >
                      Preço Unit. <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Situação</th>
                  {canManage && <th className="px-4 py-3 text-right">Ações</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedProducts.map((product) => (
                  <tr
                    key={product.id}
                    className={`hover:bg-slate-50 ${!product.ativo ? 'opacity-60' : ''}`}
                  >
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {product.nome}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {product.sku}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {product.categorias?.nome || '—'}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {product.quantidade}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {formatCurrency(Number(product.preco_unitario))}
                    </td>
                    <td className="px-4 py-3">
                      {!product.ativo ? (
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                          Inativo
                        </span>
                      ) : (
                        <StockBadge
                          quantity={product.quantidade}
                          minimumStock={product.estoque_minimo}
                        />
                      )}
                    </td>
                    {canManage && (
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/produtos/${product.id}/editar`}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand"
                            title="Editar produto"
                          >
                            <Edit2 className="h-4 w-4" />
                          </Link>
                          <button
                            onClick={() => setConfirmTarget(product)}
                            className={`rounded-lg p-1.5 hover:bg-slate-100 ${
                              product.ativo
                                ? 'text-slate-500 hover:text-red-600'
                                : 'text-slate-500 hover:text-success'
                            }`}
                            title={product.ativo ? 'Desativar produto' : 'Reativar produto'}
                          >
                            <Power className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {filteredProducts.length > PAGE_SIZE && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
            <span>
              Mostrando {(page - 1) * PAGE_SIZE + 1}–
              {Math.min(page * PAGE_SIZE, filteredProducts.length)} de{' '}
              {filteredProducts.length}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 font-medium">
                {page} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title={confirmTarget?.ativo ? 'Desativar produto' : 'Reativar produto'}
        description={
          confirmTarget?.ativo
            ? `Deseja desativar "${confirmTarget.nome}"? Produtos inativos não podem receber movimentações.`
            : `Deseja reativar "${confirmTarget?.nome}"?`
        }
        confirmLabel={confirmTarget?.ativo ? 'Desativar' : 'Reativar'}
        variant={confirmTarget?.ativo ? 'danger' : 'primary'}
        loading={toggling}
        onConfirm={handleToggleActive}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
}
