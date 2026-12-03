export type UserRole = 'admin' | 'manager' | 'stock_clerk' | 'employee';

export type MovementType = 'entry' | 'exit';

export type StockStatus = 'normal' | 'low' | 'out';

export interface Profile {
  id: string;
  nome: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface Category {
  id: string;
  nome: string;
  descricao: string | null;
  created_at: string;
}

export interface Product {
  id: string;
  nome: string;
  sku: string;
  descricao: string | null;
  category_id: string | null;
  quantity: number;
  minimum_stock: number;
  unit_price: number;
  active: boolean;
  created_at: string;
  updated_at: string;
  categories?: Pick<Category, 'id' | 'nome'> | null;
}

export interface Movement {
  id: string;
  product_id: string;
  user_id: string;
  type: MovementType;
  quantity: number;
  notes: string | null;
  idempotency_key: string | null;
  created_at: string;
  products?: Pick<Product, 'id' | 'nome' | 'sku'> | null;
  profiles?: Pick<Profile, 'id' | 'nome' | 'email'> | null;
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
