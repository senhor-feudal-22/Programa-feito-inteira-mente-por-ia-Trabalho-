import { describe, expect, it } from 'vitest';
import { permissions } from '@/lib/permissions';

describe('RBAC Permissions', () => {
  it('grants full access to admin', () => {
    expect(permissions.canViewDashboard('admin')).toBe(true);
    expect(permissions.canManageProducts('admin')).toBe(true);
    expect(permissions.canRegisterMovements('admin')).toBe(true);
    expect(permissions.canExportReports('admin')).toBe(true);
    expect(permissions.canManageUsers('admin')).toBe(true);
  });

  it('grants supervisory access to manager', () => {
    expect(permissions.canViewDashboard('gerente')).toBe(true);
    expect(permissions.canExportReports('gerente')).toBe(true);
    expect(permissions.canManageProducts('gerente')).toBe(false);
    expect(permissions.canRegisterMovements('gerente')).toBe(false);
    expect(permissions.canManageUsers('gerente')).toBe(false);
  });

  it('grants operational access to stock_clerk', () => {
    expect(permissions.canManageProducts('estoquista')).toBe(false);
    expect(permissions.canRegisterMovements('estoquista')).toBe(true);
    expect(permissions.canViewDashboard('estoquista')).toBe(false);
    expect(permissions.canManageUsers('estoquista')).toBe(false);
  });

  it('grants read-only access to employee', () => {
    expect(permissions.canViewMovements('funcionario')).toBe(true);
    expect(permissions.canManageProducts('funcionario')).toBe(false);
    expect(permissions.canRegisterMovements('funcionario')).toBe(false);
    expect(permissions.canViewDashboard('funcionario')).toBe(false);
  });
});
