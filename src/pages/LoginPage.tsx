import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Boxes, Lock, Mail, AlertCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import { loginSchema } from '@/lib/validations';

function getSignInErrorMessage(error: Error & { code?: string }) {
  if (error.code === 'invalid_credentials') {
    return 'E-mail ou senha inválidos. Verifique suas credenciais.';
  }
  if (error.code === 'email_not_confirmed') {
    return 'Confirme seu e-mail no Supabase antes de entrar.';
  }
  if (error.name === 'AuthRetryableFetchError') {
    return 'Não foi possível conectar ao Supabase. Verifique sua conexão e a configuração do projeto.';
  }
  return error.message || 'Não foi possível concluir o login. Tente novamente.';
}

export function LoginPage() {
  const { user, signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.errors[0].message);
      return;
    }

    setSubmitting(true);
    try {
      const { error: authError } = await signIn(
        parsed.data.email,
        parsed.data.password
      );
      if (authError) {
        setError(getSignInErrorMessage(authError));
      }
    } catch (error) {
      setError(
        error instanceof Error
          ? getSignInErrorMessage(error)
          : 'Não foi possível concluir o login. Tente novamente.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-navy text-white shadow-md">
            <Boxes className="h-8 w-8 text-brand" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-navy">
            StockMaster Pro
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Sistema Inteligente de Gerenciamento de Estoque
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
            <AlertCircle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
            <div>
              <p className="font-semibold">Configuração do Supabase pendente</p>
              <p className="mt-0.5 text-xs">
                Defina <code>VITE_SUPABASE_URL</code> e{' '}
                <code>VITE_SUPABASE_ANON_KEY</code>{' '}
                {import.meta.env.DEV
                  ? 'no arquivo .env e reinicie o servidor local.'
                  : 'em Vercel > Settings > Environment Variables e faça um novo deploy.'}
              </p>
            </div>
          </div>
        )}

        <div className="card p-6 sm:p-8">
          <h2 className="font-heading text-lg font-semibold text-slate-900">
            Acessar sua conta
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Insira suas credenciais corporativas para continuar.
          </p>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                E-mail
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nome@empresa.com"
                  className="input-field pl-9"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Senha
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input-field pl-9"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !isSupabaseConfigured}
              className="btn-primary w-full py-2.5"
            >
              {submitting
                ? 'Entrando...'
                : isSupabaseConfigured
                  ? 'Entrar no Sistema'
                  : 'Autenticação indisponível'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
