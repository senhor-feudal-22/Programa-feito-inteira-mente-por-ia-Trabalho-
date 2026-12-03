import { UserRole } from '@/types/database';

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrador',
  manager: 'Gerente',
  stock_clerk: 'Estoquista',
  employee: 'Funcionário Autorizado',
};

export const permissions = {
  canViewDashboard: (role?: UserRole) =>
    role === 'admin' || role === 'manager',
  canManageProducts: (role?: UserRole) =>
    role === 'admin',
  canRegisterMovements: (role?: UserRole) =>
    role === 'admin' || role === 'stock_clerk',
  canViewMovements: (role?: UserRole) =>
    Boolean(role),
  canExportReports: (role?: UserRole) =>
    role === 'admin' || role === 'manager',
  canManageUsers: (role?: UserRole) =>
    role === 'admin',
};
