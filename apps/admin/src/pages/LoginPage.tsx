import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, ShieldAlert } from 'lucide-react';
import { ApiClientError } from '../lib/api';
import { useAuth } from '../lib/authContext';

export function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRateLimited, setIsRateLimited] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsRateLimited(false);
    setSubmitting(true);

    try {
      await login(email.trim(), password);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setIsRateLimited(err.status === 429);
        setError(err.message);
      } else {
        setError('Não foi possível conectar ao servidor.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-nuca-dark-blue via-nuca-primary-dark to-nuca-primary px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-white p-8 shadow-2xl">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-nuca-primary/10 text-nuca-primary">
            <Lock size={24} />
          </div>
          <h1 className="font-rubik text-2xl font-bold text-nuca-primary-dark">
            Painel Administrativo
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Núcleo Campinas — Acesso restrito à diretoria
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-slate-700">
              E-mail institucional
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nome@nucleocampinas.org"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition-all focus:border-nuca-primary focus:bg-white focus:ring-2 focus:ring-nuca-primary/20"
            />
          </div>

          <div>
            <label
              htmlFor="current-password"
              className="mb-1.5 block text-sm font-semibold text-slate-700"
            >
              Senha
            </label>
            <div className="relative">
              <input
                id="current-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                enterKeyHint="done"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Digite sua senha"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pr-12 pl-4 text-sm text-slate-900 outline-none transition-all focus:border-nuca-primary focus:bg-white focus:ring-2 focus:ring-nuca-primary/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-500 hover:text-slate-800"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-sm font-medium ${
                isRateLimited
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-red-200 bg-red-50 text-red-800'
              }`}
            >
              <ShieldAlert size={18} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-nuca-primary py-3 text-sm font-bold text-white shadow-md transition-colors hover:bg-nuca-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Autenticando...' : 'Entrar no painel'}
          </button>
        </form>
      </div>
    </div>
  );
}
