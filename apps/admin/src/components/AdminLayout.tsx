import { useState, type ReactNode } from 'react';
import {
  Building2,
  GraduationCap,
  Handshake,
  HelpCircle,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Rocket,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../lib/authContext';
import type { PublishStatusResponse } from '../lib/types';

export type AdminNavKey =
  | 'dashboard'
  | 'institutional'
  | 'universities'
  | 'partners'
  | 'faq'
  | 'users'
  | 'audit'
  | 'password';

interface NavItem {
  key: AdminNavKey;
  label: string;
  icon: typeof LayoutDashboard;
  superAdminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'Visão Geral', icon: LayoutDashboard },
  { key: 'institutional', label: 'Institucional & Números', icon: Building2 },
  { key: 'universities', label: 'Faculdades Parceiras', icon: GraduationCap },
  { key: 'partners', label: 'Empresas Parceiras', icon: Handshake },
  { key: 'faq', label: 'SAC / Perguntas Frequentes', icon: HelpCircle },
  { key: 'users', label: 'Usuários Admin', icon: Users, superAdminOnly: true },
  { key: 'audit', label: 'Logs de Auditoria', icon: History, superAdminOnly: true },
  { key: 'password', label: 'Minha Senha', icon: KeyRound },
];

interface AdminLayoutProps {
  activeNav: AdminNavKey;
  onSelectNav: (key: AdminNavKey) => void;
  publishStatus: PublishStatusResponse | null;
  publishing: boolean;
  onTriggerPublish: () => void;
  children: ReactNode;
}

export function AdminLayout({
  activeNav,
  onSelectNav,
  publishStatus,
  publishing,
  onTriggerPublish,
  children,
}: AdminLayoutProps) {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.superAdminOnly || user?.role === 'super_admin',
  );

  const cooldown = publishStatus?.cooldownRemainingSeconds ?? 0;
  const hasPending = publishStatus?.hasPendingChanges ?? false;
  const pendingCount = publishStatus?.pendingChangesCount ?? 0;

  function handleNavClick(key: AdminNavKey) {
    onSelectNav(key);
    setMobileMenuOpen(false);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-nuca-dark-blue text-slate-200">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <div>
          <span className="font-rubik text-lg font-bold tracking-tight text-white">
            NuCa <span className="text-nuca-secondary">Admin</span>
          </span>
          <p className="text-xs text-slate-400">Núcleo Campinas</p>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Fechar menu"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X size={20} />
        </button>
      </div>

      <nav aria-label="Menu administrativo" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleNavClick(item.key)}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                active
                  ? 'bg-nuca-primary text-white shadow-sm'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon size={18} className={active ? 'text-nuca-secondary' : 'text-slate-400'} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="mb-3 rounded-xl bg-white/5 px-3 py-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-nuca-secondary">
            <ShieldCheck size={14} />
            <span>{user?.role === 'super_admin' ? 'Super Administrador' : 'Editor'}</span>
          </div>
          <p className="mt-1 truncate text-sm font-semibold text-white">{user?.name}</p>
          <p className="truncate text-xs text-slate-400">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
        >
          <LogOut size={15} />
          Sair do painel
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar Desktop */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Drawer Mobile */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw]">{sidebarContent}</aside>
        </div>
      )}

      {/* Conteúdo Principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu"
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  hasPending
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    hasPending ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                />
                {hasPending
                  ? `${pendingCount} ${pendingCount === 1 ? 'alteração pendente' : 'alterações pendentes'}`
                  : 'Site público sincronizado'}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={publishing || cooldown > 0}
            onClick={onTriggerPublish}
            className="inline-flex items-center gap-2 rounded-xl bg-nuca-secondary px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-nuca-teal disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Rocket size={16} />
            {publishing
              ? 'Publicando...'
              : cooldown > 0
                ? `Aguarde ${cooldown}s`
                : 'Publicar no Site'}
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
