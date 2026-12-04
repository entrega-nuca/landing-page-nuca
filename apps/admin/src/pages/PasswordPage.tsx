import { useState, type FormEvent } from 'react';
import { Check, Eye, EyeOff, KeyRound, X } from 'lucide-react';
import { ToastBanner, type ToastMessage } from '../components/ToastBanner';
import { ApiClientError } from '../lib/api';
import { useAuth } from '../lib/authContext';
import { checkStrongPasswordRules, isStrongPassword } from '../lib/format';

export function PasswordPage() {
  const { changePassword } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const rules = checkStrongPasswordRules(newPassword);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isStrongPassword(newPassword)) {
      setToast({ type: 'error', text: 'A nova senha não atende a todos os requisitos.' });
      return;
    }

    setSaving(true);
    setToast(null);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setToast({
        type: 'success',
        text: 'Senha alterada com sucesso. Todas as outras sessões ativas foram encerradas.',
      });
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Erro ao alterar senha.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="font-rubik text-2xl font-bold text-nuca-primary-dark">Alterar Minha Senha</h1>
        <p className="mt-1 text-sm text-slate-600">
          Por segurança, ao trocar sua senha todas as demais sessões abertas em outros dispositivos serão revogadas.
        </p>
      </div>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label htmlFor="pwd-current" className="mb-1.5 block text-sm font-semibold text-slate-700">
            Senha atual
          </label>
          <div className="relative">
            <input
              id="pwd-current"
              type={showCurrent ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 py-2.5 pr-10 pl-3.5 text-sm outline-none focus:border-nuca-primary"
            />
            <button
              type="button"
              onClick={() => setShowCurrent((prev) => !prev)}
              aria-label={showCurrent ? 'Ocultar senha atual' : 'Mostrar senha atual'}
              className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500"
            >
              {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="pwd-new" className="mb-1.5 block text-sm font-semibold text-slate-700">
            Nova senha
          </label>
          <div className="relative">
            <input
              id="pwd-new"
              type={showNew ? 'text' : 'password'}
              autoComplete="new-password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 py-2.5 pr-10 pl-3.5 text-sm outline-none focus:border-nuca-primary"
            />
            <button
              type="button"
              onClick={() => setShowNew((prev) => !prev)}
              aria-label={showNew ? 'Ocultar nova senha' : 'Mostrar nova senha'}
              className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500"
            >
              {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          <ul className="mt-3 space-y-1 text-xs">
            {rules.map((rule) => (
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

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-nuca-primary px-5 py-2.5 text-sm font-bold text-white hover:bg-nuca-primary-dark disabled:opacity-60"
        >
          <KeyRound size={16} />
          {saving ? 'Atualizando...' : 'Atualizar Senha'}
        </button>
      </form>
    </div>
  );
}
