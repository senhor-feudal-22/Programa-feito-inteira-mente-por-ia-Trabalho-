import { useState } from 'react';
import { Save } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { usersService } from '@/services/usersService';
import { ROLE_LABELS } from '@/lib/permissions';
import { isSupabaseConfigured } from '@/lib/supabase';

export function SettingsPage() {
  const { profile, refreshProfile } = useAuth();
  const { showToast } = useToast();
  const [nome, setNome] = useState(profile?.nome || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || nome.trim().length < 2) {
      showToast('O nome deve ter pelo menos 2 caracteres.', 'error');
      return;
    }

    setSaving(true);
    try {
      await usersService.updateName(profile.id, nome);
      await refreshProfile();
      showToast('Perfil atualizado com sucesso.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-slate-900">
          Configurações
        </h1>
        <p className="text-sm text-slate-500">
          Gerencie suas informações pessoais e verifique o status do sistema.
        </p>
      </div>

      <form onSubmit={handleSave} className="card space-y-4 p-6">
        <h2 className="font-heading text-base font-semibold text-slate-900">
          Meus Dados
        </h2>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Nome Completo
          </label>
          <input
            type="text"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            className="input-field"
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              E-mail
            </label>
            <input
              type="email"
              value={profile?.email || ''}
              disabled
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Perfil de Acesso
            </label>
            <input
              type="text"
              value={profile?.papel ? ROLE_LABELS[profile.papel] : ''}
              disabled
              className="input-field"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'Salvando...' : 'Salvar Alterações'}
          </button>
        </div>
      </form>

      <div className="card p-6">
        <h2 className="font-heading text-base font-semibold text-slate-900">
          Status da Infraestrutura
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Conexão com Supabase:{' '}
          <span
            className={`font-semibold ${
              isSupabaseConfigured ? 'text-success' : 'text-amber-600'
            }`}
          >
            {isSupabaseConfigured ? 'Configurada' : 'Pendente (.env)'}
          </span>
        </p>
      </div>
    </div>
  );
}
