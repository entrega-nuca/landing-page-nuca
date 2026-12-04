import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Check, Eye, EyeOff, LockOpen, Plus, Trash2, X } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ModalDialog } from '../components/ModalDialog';
import { ToastBanner, type ToastMessage } from '../components/ToastBanner';
import { ApiClientError, usersApi } from '../lib/api';
import { useAuth } from '../lib/authContext';
import { checkStrongPasswordRules, formatDateTimeBr, isStrongPassword } from '../lib/format';
import type { AdminRole, PublicAdminUser } from '../lib/types';

export function UsersPage() {
  const { user: currentUser } = useAuth();
  const [items, setItems] = useState<PublicAdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<AdminRole>('editor');
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<PublicAdminUser | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadList = useCallback(async () => {
    try {
      const res = await usersApi.list();
      setItems(res.items);
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Erro ao carregar usuários.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  async function handleCreateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isStrongPassword(password)) {
      setModalError('A senha não atende a todos os critérios de segurança listados abaixo.');
      return;
    }

    setSaving(true);
    setModalError(null);
    setToast(null);
    try {
      await usersApi.create({ name: name.trim(), email: email.trim(), password, role });
      setCreateOpen(false);
      setName('');
      setEmail('');
      setPassword('');
      setRole('editor');
      setToast({ type: 'success', text: 'Usuário administrador criado com sucesso.' });
      await loadList();
    } catch (err) {
      setModalError(err instanceof ApiClientError ? err.message : 'Erro ao criar usuário.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(target: PublicAdminUser) {
    try {
      await usersApi.update(target.id, { isActive: !target.isActive });
      setToast({
        type: 'success',
        text: target.isActive
          ? 'Usuário desativado e sessões revogadas.'
          : 'Usuário reativado com sucesso.',
      });
      await loadList();
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Erro ao atualizar usuário.',
      });
    }
  }

  async function handleRoleChange(target: PublicAdminUser, nextRole: AdminRole) {
    try {
      await usersApi.update(target.id, { role: nextRole });
      setToast({ type: 'success', text: 'Permissão atualizada.' });
      await loadList();
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Erro ao alterar permissão.',
      });
    }
  }

  async function handleUnlock(target: PublicAdminUser) {
    try {
      await usersApi.unlock(target.id);
      setToast({ type: 'success', text: `Conta de ${target.name} desbloqueada.` });
      await loadList();
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Erro ao desbloquear conta.',
      });
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await usersApi.delete(deleteTarget.id);
      setDeleteTarget(null);
      setToast({ type: 'success', text: 'Usuário removido.' });
      await loadList();
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Erro ao excluir usuário.',
      });
    } finally {
      setDeleting(false);
    }
  }

  const pwdRules = checkStrongPasswordRules(password);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-rubik text-2xl font-bold text-nuca-primary-dark">
            Usuários Administradores
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Gerencie quem pode acessar o painel, altere permissões e desbloqueie contas bloqueadas por tentativas inválidas.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setModalError(null);
            setCreateOpen(true);
          }}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-nuca-primary px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-nuca-primary-dark"
        >
          <Plus size={16} />
          Novo Usuário
        </button>
      </div>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="divide-y divide-slate-100">
            {items.map((item) => {
              const isSelf = item.id === currentUser?.id;
              const isLocked = item.lockedUntil !== null || item.failedAttempts >= 5;

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-rubik text-base font-bold text-nuca-primary-dark">
                        {item.name}
                      </span>
                      {isSelf && (
                        <span className="rounded bg-nuca-primary/10 px-2 py-0.5 text-xs font-semibold text-nuca-primary">
                          Você
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          item.isActive
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {item.isActive ? 'Ativo' : 'Inativo'}
                      </span>
                      {isLocked && (
                        <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800">
                          Bloqueado ({item.failedAttempts} falhas)
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-600">{item.email}</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Último login: {formatDateTimeBr(item.lastLoginAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Papel de ${item.name}`}
                      disabled={isSelf}
                      value={item.role}
                      onChange={(e) => void handleRoleChange(item, e.target.value as AdminRole)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-50"
                    >
                      <option value="editor">Editor</option>
                      <option value="super_admin">Super Admin</option>
                    </select>

                    {isLocked && (
                      <button
                        type="button"
                        onClick={() => void handleUnlock(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                      >
                        <LockOpen size={14} />
                        Desbloquear
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isSelf}
                      onClick={() => void handleToggleActive(item)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      {item.isActive ? 'Desativar' : 'Ativar'}
                    </button>

                    <button
                      type="button"
                      disabled={isSelf}
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Excluir ${item.name}`}
                      className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50 disabled:opacity-40"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <ModalDialog
        open={createOpen}
        title="Criar Novo Usuário"
        onClose={() => {
          setModalError(null);
          setCreateOpen(false);
        }}
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div>
            <label htmlFor="new-user-name" className="mb-1 block text-sm font-semibold text-slate-700">
              Nome completo
            </label>
            <input
              id="new-user-name"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-nuca-primary"
            />
          </div>

          <div>
            <label htmlFor="new-user-email" className="mb-1 block text-sm font-semibold text-slate-700">
              E-mail
            </label>
            <input
              id="new-user-email"
              type="email"
              required
              maxLength={255}
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-nuca-primary"
            />
          </div>

          <div>
            <label htmlFor="new-user-role" className="mb-1 block text-sm font-semibold text-slate-700">
              Nível de acesso
            </label>
            <select
              id="new-user-role"
              value={role}
              onChange={(e) => setRole(e.target.value as AdminRole)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-nuca-primary"
            >
              <option value="editor">Editor (edita conteúdos e publica)</option>
              <option value="super_admin">Super Admin (acesso total + usuários + auditoria)</option>
            </select>
          </div>

          <div>
            <label htmlFor="new-user-pwd" className="mb-1 block text-sm font-semibold text-slate-700">
              Senha inicial forte
            </label>
            <div className="relative">
              <input
                id="new-user-pwd"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 py-2 pr-10 pl-3.5 text-sm outline-none focus:border-nuca-primary"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <ul className="mt-2.5 space-y-1 text-xs">
              {pwdRules.map((rule) => (
                <li
                  key={rule.label}
                  className={`flex items-center gap-1.5 ${
                    rule.valid ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  {rule.valid ? <Check size={14} /> : <X size={14} />}
                  <span>{rule.label}</span>
                </li>
              ))}
            </ul>
          </div>

          {modalError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800"
            >
              {modalError}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setModalError(null);
                setCreateOpen(false);
              }}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-nuca-primary px-5 py-2 text-sm font-bold text-white hover:bg-nuca-primary-dark disabled:opacity-60"
            >
              {saving ? 'Criando...' : 'Criar Usuário'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Excluir Usuário"
        description={`Tem certeza que deseja excluir "${deleteTarget?.name ?? ''}" (${deleteTarget?.email ?? ''})?`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
