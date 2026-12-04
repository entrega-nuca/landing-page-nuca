import { useCallback, useEffect, useState } from 'react';
import { AdminLayout, type AdminNavKey } from './components/AdminLayout';
import { ToastBanner, type ToastMessage } from './components/ToastBanner';
import { ApiClientError, publishApi } from './lib/api';
import { AuthProvider, useAuth } from './lib/authContext';
import type { PublishStatusResponse } from './lib/types';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { DashboardPage } from './pages/DashboardPage';
import { FaqPage } from './pages/FaqPage';
import { InstitutionalPage } from './pages/InstitutionalPage';
import { LoginPage } from './pages/LoginPage';
import { PartnersPage } from './pages/PartnersPage';
import { PasswordPage } from './pages/PasswordPage';
import { UniversitiesPage } from './pages/UniversitiesPage';
import { UsersPage } from './pages/UsersPage';

function AdminWorkspace() {
  const { user, loading } = useAuth();
  const [activeNav, setActiveNav] = useState<AdminNavKey>('dashboard');
  const [publishStatus, setPublishStatus] = useState<PublishStatusResponse | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [globalToast, setGlobalToast] = useState<ToastMessage | null>(null);

  const refreshPublishStatus = useCallback(async () => {
    if (!user) return;
    try {
      const status = await publishApi.status();
      setPublishStatus(status);
    } catch {
      // Erros de sessão já são tratados pelo AuthContext
    }
  }, [user]);

  useEffect(() => {
    void refreshPublishStatus();
  }, [refreshPublishStatus]);

  // Decrementa cooldown visualmente a cada segundo quando ativo.
  const cooldownRemaining = publishStatus?.cooldownRemainingSeconds ?? 0;
  useEffect(() => {
    if (cooldownRemaining <= 0) return;
    const timer = window.setInterval(() => {
      setPublishStatus((prev) =>
        prev && prev.cooldownRemainingSeconds > 0
          ? { ...prev, cooldownRemainingSeconds: prev.cooldownRemainingSeconds - 1 }
          : prev,
      );
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownRemaining]);

  async function handleTriggerPublish() {
    setPublishing(true);
    setGlobalToast(null);
    try {
      const res = await publishApi.trigger();
      setGlobalToast({
        type: 'success',
        text: `Publicação iniciada na Vercel (${res.changesCount} alterações incluídas). O site será atualizado em ~1 minuto.`,
      });
      await refreshPublishStatus();
    } catch (err) {
      setGlobalToast({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Erro ao acionar publicação.',
      });
    } finally {
      setPublishing(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-nuca-primary/20 border-t-nuca-primary" />
          <p className="text-sm font-medium text-slate-600">Verificando sessão...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const isSuperAdmin = user.role === 'super_admin';
  const resolvedNav: AdminNavKey =
    !isSuperAdmin && (activeNav === 'users' || activeNav === 'audit') ? 'dashboard' : activeNav;

  return (
    <AdminLayout
      activeNav={resolvedNav}
      onSelectNav={(key) => {
        setGlobalToast(null);
        setActiveNav(key);
      }}
      publishStatus={publishStatus}
      publishing={publishing}
      onTriggerPublish={() => void handleTriggerPublish()}
    >
      <div className="space-y-5">
        <ToastBanner toast={globalToast} onDismiss={() => setGlobalToast(null)} />

        {resolvedNav === 'dashboard' && (
          <DashboardPage
            publishStatus={publishStatus}
            publishing={publishing}
            onTriggerPublish={() => void handleTriggerPublish()}
            onNavigate={setActiveNav}
          />
        )}

        {resolvedNav === 'institutional' && (
          <InstitutionalPage
            onContentMutated={() => void refreshPublishStatus()}
            onNavigate={setActiveNav}
          />
        )}

        {resolvedNav === 'universities' && (
          <UniversitiesPage onContentMutated={() => void refreshPublishStatus()} />
        )}

        {resolvedNav === 'partners' && (
          <PartnersPage onContentMutated={() => void refreshPublishStatus()} />
        )}

        {resolvedNav === 'faq' && (
          <FaqPage onContentMutated={() => void refreshPublishStatus()} />
        )}

        {resolvedNav === 'users' && isSuperAdmin && <UsersPage />}

        {resolvedNav === 'audit' && isSuperAdmin && <AuditLogsPage />}

        {resolvedNav === 'password' && <PasswordPage />}
      </div>
    </AdminLayout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AdminWorkspace />
    </AuthProvider>
  );
}
