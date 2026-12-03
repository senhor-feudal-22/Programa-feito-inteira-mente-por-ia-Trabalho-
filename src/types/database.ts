export type UserRole = 'admin' | 'gerente' | 'estoquista' | 'funcionario';

export type MovementType = 'entrada' | 'saida';

export type StockStatus = 'normal' | 'low' | 'out';

export interface Profile {
  id: string;
  nome: string;
  email: string;
  papel: UserRole;
  criado_em: string;
}

export interface Category {
  id: string;
  nome: string;
  descricao: string | null;
  criado_em: string;
}

export interface Product {
  id: string;
  nome: string;
  sku: string;
  descricao: string | null;
  categoria_id: string | null;
  quantidade: number;
  estoque_minimo: number;
  preco_unitario: number;
  ativo: boolean;
  criado_em: string;
  atualizado_em: string;
  categorias?: Pick<Category, 'id' | 'nome'> | null;
}

export interface Movement {
  id: string;
  produto_id: string;
  usuario_id: string;
  tipo: MovementType;
  quantidade: number;
  observacoes: string | null;
  chave_idempotencia: string | null;
  criado_em: string;
  produtos?: Pick<Product, 'id' | 'nome' | 'sku'> | null;
  perfis?: Pick<Profile, 'id' | 'nome' | 'email'> | null;
}

export interface DashboardMetrics {
  totalProducts: number;
  totalUnits: number;
  estimatedValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalEntries: number;
  totalExits: number;
}
