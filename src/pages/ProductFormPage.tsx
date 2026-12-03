import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { productsService } from '@/services/productsService';
import { categoriesService } from '@/services/categoriesService';
import { Category } from '@/types/database';
import { productSchema } from '@/lib/validations';
import { useToast } from '@/contexts/ToastContext';

export function ProductFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);

  const [nome, setNome] = useState('');
  const [sku, setSku] = useState('');
  const [descricao, setDescricao] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [quantity, setQuantity] = useState('0');
  const [minimumStock, setMinimumStock] = useState('5');
  const [unitPrice, setUnitPrice] = useState('0');
  const [active, setActive] = useState(true);

  useEffect(() => {
    categoriesService.list().then(setCategories).catch(() => {});
    if (isEditing && id) {
      productsService
        .getById(id)
        .then((p) => {
          setNome(p.nome);
          setSku(p.sku);
          setDescricao(p.descricao || '');
          setCategoryId(p.categoria_id || '');
          setQuantity(String(p.quantidade));
          setMinimumStock(String(p.estoque_minimo));
          setUnitPrice(String(p.preco_unitario));
          setActive(p.ativo);
        })
        .catch((err) => {
          showToast(err.message, 'error');
          navigate('/produtos');
        })
        .finally(() => setLoading(false));
    }
  }, [id, isEditing, navigate, showToast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsed = productSchema.safeParse({
      nome,
      sku,
      descricao,
      category_id: categoryId || null,
      quantity,
      minimum_stock: minimumStock,
      unit_price: unitPrice,
      active,
    });

    if (!parsed.success) {
      showToast(parsed.error.errors[0].message, 'error');
      return;
    }

    setSubmitting(true);
    try {
      if (isEditing && id) {
        const { quantity: _q, ...updateData } = parsed.data;
        await productsService.update(id, updateData);
        showToast('Produto atualizado com sucesso.', 'success');
      } else {
        await productsService.create(parsed.data);
        showToast('Produto cadastrado com sucesso.', 'success');
      }
      navigate('/produtos');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to="/produtos"
          className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">
            {isEditing ? 'Editar Produto' : 'Cadastro de Produto'}
          </h1>
          <p className="text-sm text-slate-500">
            {isEditing
              ? 'Atualize as informações cadastrais do produto.'
              : 'Preencha os dados para incluir um novo item no estoque.'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-5 p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Nome do Produto *
            </label>
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="input-field"
              placeholder="Ex: Mouse Sem Fio Logitech"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Código / SKU *
            </label>
            <input
              type="text"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              className="input-field uppercase"
              placeholder="Ex: PER-001"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Categoria
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="input-field"
            >
              <option value="">Sem categoria</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              {isEditing ? 'Quantidade Atual (via Movimentações)' : 'Quantidade Inicial *'}
            </label>
            <input
              type="number"
              min="0"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              disabled={isEditing}
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Estoque Mínimo *
            </label>
            <input
              type="number"
              min="0"
              value={minimumStock}
              onChange={(e) => setMinimumStock(e.target.value)}
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Preço Unitário (R$) *
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              className="input-field"
              required
            />
          </div>

          <div className="flex items-center gap-2 pt-6">
            <input
              id="active"
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-brand focus:ring-brand"
            />
            <label htmlFor="active" className="text-sm font-medium text-slate-700">
              Produto ativo no catálogo
            </label>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Descrição
            </label>
            <textarea
              rows={3}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              className="input-field"
              placeholder="Detalhes adicionais, especificações ou localização..."
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
          <Link to="/produtos" className="btn-secondary">
            Cancelar
          </Link>
          <button type="submit" disabled={submitting} className="btn-primary">
            <Save className="h-4 w-4" />
            {submitting ? 'Salvando...' : 'Salvar Produto'}
          </button>
        </div>
      </form>
    </div>
  );
}
