import { UserRole } from '@/types/database';

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrador',
  gerente: 'Gerente',
  estoquista: 'Estoquista',
  funcionario: 'Funcionário Autorizado',
};

export const permissions = {
  canViewDashboard: (papel?: UserRole) =>
    papel === 'admin' || papel === 'gerente',
  canManageProducts: (papel?: UserRole) =>
    papel === 'admin' || papel === 'estoquista',
  canRegisterMovements: (papel?: UserRole) =>
    papel === 'admin' || papel === 'estoquista',
  canViewMovements: (papel?: UserRole) =>
    Boolean(papel),
  canExportReports: (papel?: UserRole) =>
    papel === 'admin' || papel === 'gerente',
  canManageUsers: (papel?: UserRole) =>
    papel === 'admin',
};
