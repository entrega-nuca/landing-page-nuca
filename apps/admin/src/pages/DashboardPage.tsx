import { useEffect, useState } from 'react';
import {
  Building2,
  GraduationCap,
  Handshake,
  HelpCircle,
  Mail,
  MapPin,
  Rocket,
} from 'lucide-react';
import type { AdminNavKey } from '../components/AdminLayout';
import { faqApi, institutionalApi, partnersApi } from '../lib/api';
import { formatDateTimeBr } from '../lib/format';
import type { InstitutionalData, PublishStatusResponse } from '../lib/types';

interface DashboardPageProps {
  publishStatus: PublishStatusResponse | null;
  publishing: boolean;
  onTriggerPublish: () => void;
  onNavigate: (nav: AdminNavKey) => void;
}

export function DashboardPage({
  publishStatus,
  publishing,
  onTriggerPublish,
  onNavigate,
}: DashboardPageProps) {
  const [institutional, setInstitutional] = useState<InstitutionalData | null>(null);
  const [partnersCount, setPartnersCount] = useState<number>(0);
  const [faqCount, setFaqCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([institutionalApi.get(), partnersApi.list(), faqApi.list()])
      .then(([instRes, partnersRes, faqRes]) => {
        if (!active) return;
        setInstitutional(instRes.data);
        setPartnersCount(partnersRes.items.filter((p) => p.isActive).length);
        setFaqCount(faqRes.items.filter((f) => f.isActive).length);
      })
      .catch(() => {
        if (active) setError('Não foi possível carregar o resumo do sistema.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const cooldown = publishStatus?.cooldownRemainingSeconds ?? 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-rubik text-2xl font-bold text-nuca-primary-dark">Visão Geral</h1>
        <p className="mt-1 text-sm text-slate-600">
          Resumo dos dados publicados no site institucional e controle de geração estática (SEO).
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <button
            type="button"
            onClick={() => onNavigate('universities')}
            className="flex items-start justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-all hover:border-nuca-secondary/50 hover:shadow-md"
          >
            <div>
              <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Instituições de Ensino (automático)
              </p>
              <p className="mt-2 font-rubik text-3xl font-bold text-nuca-primary-dark">
                {institutional?.institutionsCount ?? 0}
              </p>
              <p className="mt-1 text-xs text-emerald-700">
                Calculado pelas faculdades ativas
              </p>
            </div>
            <div className="rounded-xl bg-nuca-secondary/10 p-2.5 text-nuca-secondary">
              <GraduationCap size={22} />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('institutional')}
            className="flex items-start justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-all hover:border-nuca-primary/40 hover:shadow-md"
          >
            <div>
              <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Empresas Juniores
              </p>
              <p className="mt-2 font-rubik text-3xl font-bold text-nuca-primary-dark">
                {institutional?.ejsCount ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Federadas: {institutional?.federatedEjsLabel ?? '—'}
              </p>
            </div>
            <div className="rounded-xl bg-nuca-primary/10 p-2.5 text-nuca-primary">
              <Building2 size={22} />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('institutional')}
            className="flex items-start justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-all hover:border-nuca-primary/40 hover:shadow-md"
          >
            <div>
              <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Cidades Atendidas
              </p>
              <p className="mt-2 font-rubik text-3xl font-bold text-nuca-primary-dark">
                {institutional?.citiesCount ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Impacto: {institutional?.impactYearsLabel ?? '—'} anos
              </p>
            </div>
            <div className="rounded-xl bg-nuca-blue-light/15 p-2.5 text-nuca-primary">
              <MapPin size={22} />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('partners')}
            className="flex items-start justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-all hover:border-nuca-primary/40 hover:shadow-md"
          >
            <div>
              <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Parceiros Ativos
              </p>
              <p className="mt-2 font-rubik text-3xl font-bold text-nuca-primary-dark">
                {partnersCount}
              </p>
              <p className="mt-1 text-xs text-slate-500">Exibidos na vitrine de parceiros</p>
            </div>
            <div className="rounded-xl bg-nuca-primary/10 p-2.5 text-nuca-primary">
              <Handshake size={22} />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('faq')}
            className="flex items-start justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-all hover:border-nuca-primary/40 hover:shadow-md"
          >
            <div>
              <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Perguntas no SAC / FAQ
              </p>
              <p className="mt-2 font-rubik text-3xl font-bold text-nuca-primary-dark">
                {faqCount}
              </p>
              <p className="mt-1 text-xs text-slate-500">Publicadas também no JSON-LD</p>
            </div>
            <div className="rounded-xl bg-nuca-teal/10 p-2.5 text-nuca-teal">
              <HelpCircle size={22} />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('institutional')}
            className="flex items-start justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-all hover:border-nuca-primary/40 hover:shadow-md"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                E-mail de Contato
              </p>
              <p className="mt-2 truncate text-base font-bold text-nuca-primary-dark">
                {institutional?.contactEmail ?? '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500">Rodapé, Schema.org e Resend</p>
            </div>
            <div className="rounded-xl bg-nuca-secondary/10 p-2.5 text-nuca-secondary">
              <Mail size={22} />
            </div>
          </button>
        </div>
      )}

      {/* Card de Publicação e Histórico */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-rubik text-lg font-bold text-nuca-primary-dark">
              Publicação no Site Público (Build Estático)
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Todas as edições ficam salvas no banco. Clique em publicar para gerar o novo HTML estático na Vercel e atualizar o SEO.
            </p>
          </div>
          <button
            type="button"
            disabled={publishing || cooldown > 0}
            onClick={onTriggerPublish}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-nuca-secondary px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-nuca-teal disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Rocket size={16} />
            {publishing
              ? 'Publicando...'
              : cooldown > 0
                ? `Aguarde ${cooldown}s`
                : 'Publicar Alterações'}
          </button>
        </div>

        <div className="mt-5">
          <h3 className="mb-3 text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Últimas publicações
          </h3>
          {!publishStatus || publishStatus.recentHistory.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhuma publicação registrada até o momento.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Alterações incluídas</th>
                    <th className="py-2">Data</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {publishStatus.recentHistory.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 pr-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            item.status === 'TRIGGERED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {item.status === 'TRIGGERED' ? 'Disparado' : 'Falhou'}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 text-slate-700">{item.changesCount}</td>
                      <td className="py-2.5 text-slate-600">{formatDateTimeBr(item.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
