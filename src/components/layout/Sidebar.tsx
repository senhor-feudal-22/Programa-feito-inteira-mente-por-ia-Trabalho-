import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ArrowLeftRight,
  History,
  FileBarChart,
  Users,
  Settings,
  Boxes,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { permissions } from '@/lib/permissions';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const { profile } = useAuth();
  const role = profile?.papel;

  const navItems = [
    {
      to: '/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      visible: permissions.canViewDashboard(role),
    },
    {
      to: '/produtos',
      label: 'Produtos',
      icon: Package,
      visible: true,
    },
    {
      to: '/movimentacoes',
      label: 'Movimentações',
      icon: ArrowLeftRight,
      visible: permissions.canRegisterMovements(role),
    },
    {
      to: '/historico',
      label: 'Histórico',
      icon: History,
      visible: permissions.canViewMovements(role),
    },
    {
      to: '/relatorios',
      label: 'Relatórios',
      icon: FileBarChart,
      visible: permissions.canExportReports(role),
    },
    {
      to: '/usuarios',
      label: 'Usuários e Permissões',
      icon: Users,
      visible: permissions.canManageUsers(role),
    },
    {
      to: '/configuracoes',
      label: 'Configurações',
      icon: Settings,
      visible: true,
    },
  ].filter((item) => item.visible);

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-navy text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-white">
              <Boxes className="h-5 w-5" />
            </div>
            <div>
              <span className="font-heading text-base font-semibold tracking-tight text-white">
                StockMaster
              </span>
              <span className="ml-1 rounded bg-brand/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-blue-300">
                Pro
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Fechar menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-brand text-white shadow-sm'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4 text-xs text-slate-400">
          StockMaster Pro v1.0
        </div>
      </aside>
    </>
  );
}
