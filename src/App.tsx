import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoginPage } from '@/pages/LoginPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { ProductsPage } from '@/pages/ProductsPage';
import { ProductFormPage } from '@/pages/ProductFormPage';
import { MovementsPage } from '@/pages/MovementsPage';
import { HistoryPage } from '@/pages/HistoryPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { UsersPage } from '@/pages/UsersPage';
import { SettingsPage } from '@/pages/SettingsPage';

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />

                <Route element={<ProtectedRoute allowedRoles={['admin', 'gerente']} />}>
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/relatorios" element={<ReportsPage />} />
                </Route>

                <Route path="/produtos" element={<ProductsPage />} />

                <Route element={<ProtectedRoute allowedRoles={['admin', 'estoquista']} />}>
                  <Route path="/produtos/novo" element={<ProductFormPage />} />
                  <Route path="/produtos/:id/editar" element={<ProductFormPage />} />
                  <Route path="/movimentacoes" element={<MovementsPage />} />
                  <Route
                    path="/movimentacoes/entrada"
                    element={<MovementsPage defaultType="entrada" />}
                  />
                  <Route
                    path="/movimentacoes/saida"
                    element={<MovementsPage defaultType="saida" />}
                  />
                </Route>

                <Route path="/historico" element={<HistoryPage />} />

                <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                  <Route path="/usuarios" element={<UsersPage />} />
                </Route>

                <Route path="/configuracoes" element={<SettingsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/produtos" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
