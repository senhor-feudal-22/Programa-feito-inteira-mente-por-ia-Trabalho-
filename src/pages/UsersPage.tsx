import { useCallback, useEffect, useState } from 'react';
import { Shield } from 'lucide-react';
import { usersService } from '@/services/usersService';
import { supabase } from '@/lib/supabase';
import { Profile, UserRole } from '@/types/database';
import { ROLE_LABELS } from '@/lib/permissions';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { formatDate } from '@/lib/utils';

export function UsersPage() {
  const { profile: currentUser } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await usersService.list();
      setUsers(data);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    const channel = supabase
      .channel('users-page-profile-updates')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'perfis' },
        () => {
          void loadUsers();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadUsers]);

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    try {
      await usersService.updateRole(userId, newRole);
      showToast('Perfil de acesso atualizado.', 'success');
      await loadUsers();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-slate-900">
          Usuários e Permissões
        </h1>
        <p className="text-sm text-slate-500">
          Gerencie os perfis de acesso dos colaboradores no StockMaster Pro.
        </p>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <div className="h-7 w-7 animate-spin rounded-full border-4 border-brand border-t-transparent" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Nome</th>
                  <th className="px-4 py-3">E-mail</th>
                  <th className="px-4 py-3">Cadastro</th>
                  <th className="px-4 py-3">Perfil de Acesso</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4 text-slate-400" />
                        {u.nome}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{u.email}</td>
                    <td className="px-4 py-3 text-slate-500">
                      {formatDate(u.criado_em)}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={u.papel}
                        disabled={u.id === currentUser?.id}
                        onChange={(e) =>
                          handleRoleChange(u.id, e.target.value as UserRole)
                        }
                        className="input-field max-w-[220px]"
                      >
                        {(Object.keys(ROLE_LABELS) as UserRole[]).map((role) => (
                          <option key={role} value={role}>
                            {ROLE_LABELS[role]}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
