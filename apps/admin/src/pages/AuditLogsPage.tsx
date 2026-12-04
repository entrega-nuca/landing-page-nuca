import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ApiClientError, auditApi } from '../lib/api';
import { formatDateTimeBr } from '../lib/format';
import type { AuditLogEntry } from '../lib/types';

const ENTITY_OPTIONS = [
  { value: '', label: 'Todas as entidades' },
  { value: 'auth', label: 'Autenticação' },
  { value: 'institutional_config', label: 'Institucional' },
  { value: 'universities', label: 'Faculdades' },
  { value: 'partners', label: 'Parceiros' },
  { value: 'faq_items', label: 'SAC / FAQ' },
  { value: 'media', label: 'Uploads de Mídia' },
  { value: 'admin_users', label: 'Usuários Admin' },
  { value: 'site', label: 'Publicações' },
];

const PAGE_SIZE = 25;

export function AuditLogsPage() {
  const [items, setItems] = useState<AuditLogEntry[]>([]);
  const [entityFilter, setEntityFilter] = useState('');
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await auditApi.list({
        limit: PAGE_SIZE,
        offset: page * PAGE_SIZE,
        entity: entityFilter || undefined,
      });
      setItems(res.items);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Erro ao carregar logs de auditoria.');
    } finally {
      setLoading(false);
    }
  }, [entityFilter, page]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-rubik text-2xl font-bold text-nuca-primary-dark">
            Logs de Auditoria
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Registro imutável de acessos, falhas de login, bloqueios, alterações e publicações.
          </p>
        </div>

        <select
          aria-label="Filtrar por entidade"
          value={entityFilter}
          onChange={(e) => {
            setEntityFilter(e.target.value);
            setPage(0);
          }}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700"
        >
          {ENTITY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          Nenhum evento encontrado para este filtro.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((log) => (
            <div key={log.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-nuca-primary/10 px-2.5 py-1 font-mono text-xs font-bold text-nuca-primary-dark">
                    {log.action}
                  </span>
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                    {log.entity}
                  </span>
                  <span className="text-xs text-slate-500">IP: {log.ipAddress}</span>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {formatDateTimeBr(log.createdAt)}
                </span>
              </div>

              {(log.beforeData || log.afterData) && (
                <details className="mt-3 text-xs">
                  <summary className="cursor-pointer font-semibold text-nuca-primary hover:underline">
                    Ver detalhes do evento
                  </summary>
                  <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {log.beforeData && (
                      <pre className="overflow-x-auto rounded-xl bg-slate-900 p-3 text-[11px] text-slate-100">
                        {`Antes:\n${JSON.stringify(log.beforeData, null, 2)}`}
                      </pre>
                    )}
                    {log.afterData && (
                      <pre className="overflow-x-auto rounded-xl bg-slate-900 p-3 text-[11px] text-slate-100">
                        {`Depois:\n${JSON.stringify(log.afterData, null, 2)}`}
                      </pre>
                    )}
                  </div>
                </details>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between">
        <button
          type="button"
          disabled={page === 0}
          onClick={() => setPage((p) => Math.max(0, p - 1))}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          <ChevronLeft size={16} />
          Anterior
        </button>
        <span className="text-xs font-semibold text-slate-500">Página {page + 1}</span>
        <button
          type="button"
          disabled={items.length < PAGE_SIZE}
          onClick={() => setPage((p) => p + 1)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          Próxima
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
