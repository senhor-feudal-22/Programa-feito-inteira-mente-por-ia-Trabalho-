import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowDownCircle, ArrowUpCircle, CheckCircle2, History } from 'lucide-react';
import { productsService } from '@/services/productsService';
import { movementsService } from '@/services/movementsService';
import { MovementType, Product } from '@/types/database';
import { movementSchema } from '@/lib/validations';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';

interface MovementsPageProps {
  defaultType?: MovementType;
}

export function MovementsPage({ defaultType = 'entrada' }: MovementsPageProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { showToast } = useToast();

  const initialType: MovementType = location.pathname.includes('/saida')
    ? 'saida'
    : location.pathname.includes('/entrada')
      ? 'entrada'
      : defaultType;

  const [type, setType] = useState<MovementType>(initialType);
  const [products, setProducts] = useState<Product[]>([]);
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setType(initialType);
  }, [initialType]);

  const loadProducts = async () => {
    try {
      const data = await productsService.list({ includeInactive: false });
      setProducts(data);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const selectedProduct = products.find((p) => p.id === productId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsed = movementSchema.safeParse({
      product_id: productId,
      type,
      quantity,
      notes,
    });

    if (!parsed.success) {
      showToast(parsed.error.errors[0].message, 'error');
      return;
    }

    if (
      parsed.data.type === 'saida' &&
      selectedProduct &&
      parsed.data.quantity > selectedProduct.quantidade
    ) {
      showToast(
        `Estoque insuficiente. Disponível: ${selectedProduct.quantidade} unidade(s).`,
        'error'
      );
      return;
    }

    setSubmitting(true);
    try {
      await movementsService.register({
        ...parsed.data,
        idempotency_key: crypto.randomUUID(),
      });

      showToast(
        parsed.data.type === 'entrada'
          ? 'Entrada registrada e estoque atualizado.'
          : 'Saída registrada e estoque atualizado.',
        'success'
      );

      setQuantity('1');
      setNotes('');
      await loadProducts();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">
            Controle de Movimentações
          </h1>
          <p className="text-sm text-slate-500">
            Registre entradas e saídas com atualização atômica de estoque.
          </p>
        </div>
        <Link to="/historico" className="btn-secondary">
          <History className="h-4 w-4" />
          Ver Histórico
        </Link>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            setType('entrada');
            navigate('/movimentacoes/entrada');
          }}
          className={`flex items-center justify-center gap-2 rounded-xl border p-4 text-sm font-semibold transition-all ${
            type === 'entrada'
              ? 'border-success bg-success-light text-success shadow-sm'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <ArrowDownCircle className="h-5 w-5" />
          Nova Entrada
        </button>

        <button
          type="button"
          onClick={() => {
            setType('saida');
            navigate('/movimentacoes/saida');
          }}
          className={`flex items-center justify-center gap-2 rounded-xl border p-4 text-sm font-semibold transition-all ${
            type === 'saida'
              ? 'border-brand bg-brand-light text-brand shadow-sm'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <ArrowUpCircle className="h-5 w-5" />
          Nova Saída
        </button>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="card space-y-5 p-6">
        {loading ? (
          <div className="flex h-32 items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-4 border-brand border-t-transparent" />
          </div>
        ) : (
          <>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Produto *
              </label>
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="input-field"
                required
              >
                <option value="">Selecione um produto...</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome} ({p.sku}) — Disponível: {p.quantidade}
                  </option>
                ))}
              </select>
            </div>

            {selectedProduct && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                <span className="font-semibold text-slate-900">
                  {selectedProduct.nome}
                </span>{' '}
                • Estoque atual:{' '}
                <span className="font-semibold text-slate-900">
                  {selectedProduct.quantidade}
                </span>{' '}
                • Mínimo: {selectedProduct.estoque_minimo}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Quantidade *
                </label>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Responsável
                </label>
                <input
                  type="text"
                  value={profile?.nome || 'Usuário'}
                  disabled
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Observações
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex: Nota fiscal 1234, reposição semanal, requisição interna..."
                className="input-field"
              />
            </div>

            <div className="flex justify-end border-t border-slate-100 pt-4">
              <button
                type="submit"
                disabled={submitting}
                className={type === 'entrada' ? 'btn-success' : 'btn-primary'}
              >
                <CheckCircle2 className="h-4 w-4" />
                {submitting
                  ? 'Registrando...'
                  : type === 'entrada'
                    ? 'Confirmar Entrada'
                    : 'Confirmar Saída'}
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
