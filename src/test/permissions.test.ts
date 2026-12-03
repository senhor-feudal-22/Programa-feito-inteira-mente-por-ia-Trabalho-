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
    expect(permissions.canViewDashboard('manager')).toBe(true);
    expect(permissions.canExportReports('manager')).toBe(true);
    expect(permissions.canManageProducts('manager')).toBe(false);
    expect(permissions.canRegisterMovements('manager')).toBe(false);
    expect(permissions.canManageUsers('manager')).toBe(false);
  });

  it('grants operational access to stock_clerk', () => {
    expect(permissions.canManageProducts('stock_clerk')).toBe(false);
    expect(permissions.canRegisterMovements('stock_clerk')).toBe(true);
    expect(permissions.canViewDashboard('stock_clerk')).toBe(false);
    expect(permissions.canManageUsers('stock_clerk')).toBe(false);
  });

  it('grants read-only access to employee', () => {
    expect(permissions.canViewMovements('employee')).toBe(true);
    expect(permissions.canManageProducts('employee')).toBe(false);
    expect(permissions.canRegisterMovements('employee')).toBe(false);
    expect(permissions.canViewDashboard('employee')).toBe(false);
  });
});
