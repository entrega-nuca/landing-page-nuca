import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, GraduationCap, Plus, Save, Trash2 } from 'lucide-react';
import type { AdminNavKey } from '../components/AdminLayout';
import { ToastBanner, type ToastMessage } from '../components/ToastBanner';
import { ApiClientError, institutionalApi } from '../lib/api';
import type { InstitutionalPayload } from '../lib/types';

interface ValueItemState {
  id: string;
  text: string;
}

interface InstitutionalPageProps {
  onContentMutated: () => void;
  onNavigate: (nav: AdminNavKey) => void;
}

export function InstitutionalPage({ onContentMutated, onNavigate }: InstitutionalPageProps) {
  const [form, setForm] = useState<InstitutionalPayload | null>(null);
  const [valueItems, setValueItems] = useState<ValueItemState[]>([]);
  const nextValueIdRef = useRef(0);
  const [institutionsCount, setInstitutionsCount] = useState(0);
  const [newValueTag, setNewValueTag] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    let active = true;
    institutionalApi
      .get()
      .then(({ data }) => {
        if (!active) return;
        setInstitutionsCount(data.institutionsCount);
        setValueItems(
          data.values.map((text) => {
            nextValueIdRef.current += 1;
            return { id: `val-${nextValueIdRef.current}`, text };
          }),
        );
        setForm({
          mission: data.mission,
          vision: data.vision,
          values: data.values,
          contactEmail: data.contactEmail,
          citiesCount: data.citiesCount,
          ejsCount: data.ejsCount,
          juniorEntrepreneursLabel: data.juniorEntrepreneursLabel,
          federatedEjsLabel: data.federatedEjsLabel,
          revenueValue: data.revenueValue,
          revenueUnit: data.revenueUnit,
          revenueShortLabel: data.revenueShortLabel,
          impactYearsLabel: data.impactYearsLabel,
          impactProjectsLabel: data.impactProjectsLabel,
        });
      })
      .catch(() => {
        if (active) setToast({ type: 'error', text: 'Erro ao carregar dados institucionais.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function addValueTag() {
    const trimmed = newValueTag.trim();
    if (!trimmed || valueItems.length >= 8) return;
    nextValueIdRef.current += 1;
    setValueItems((prev) => [...prev, { id: `val-${nextValueIdRef.current}`, text: trimmed }]);
    setNewValueTag('');
  }

  function removeValueTag(id: string) {
    if (valueItems.length <= 1) return;
    setValueItems((prev) => prev.filter((item) => item.id !== id));
  }

  function moveValueTag(idx: number, direction: -1 | 1) {
    const target = idx + direction;
    if (target < 0 || target >= valueItems.length) return;
    setValueItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved!);
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;
    setToast(null);
    setSaving(true);

    try {
      const payload: InstitutionalPayload = {
        ...form,
        values: valueItems.map((item) => item.text.trim()),
      };
      const { data } = await institutionalApi.update(payload);
      setInstitutionsCount(data.institutionsCount);
      setToast({
        type: 'success',
        text: 'Informações institucionais salvas. Lembre-se de clicar em "Publicar no Site" para atualizar a página pública.',
      });
      onContentMutated();
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Erro ao salvar alterações.',
      });
    } finally {
      setSaving(false);
    }
  }

  if (loading || !form) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-96 animate-pulse rounded-2xl bg-white border border-slate-200" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-rubik text-2xl font-bold text-nuca-primary-dark">
          Informações Institucionais & Indicadores
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Estes dados alimentam a Home, o Rodapé, as páginas SEO, o Schema.org (`Organization`) e o destinatário do formulário de contato.
        </p>
      </div>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      {/* Destaque automático de IES */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-nuca-secondary/30 bg-nuca-secondary/5 p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-nuca-secondary/15 p-2.5 text-nuca-secondary">
            <GraduationCap size={22} />
          </div>
          <div>
            <p className="text-sm font-bold text-nuca-primary-dark">
              Instituições de Ensino (IES): <span className="text-nuca-secondary">{institutionsCount}</span>
            </p>
            <p className="text-xs text-slate-600">
              Calculado automaticamente com base nas faculdades parceiras ativas. Não precisa editar manualmente.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('universities')}
          className="shrink-0 rounded-xl border border-nuca-secondary/40 bg-white px-4 py-2 text-xs font-bold text-nuca-primary-dark transition-colors hover:bg-nuca-secondary/10"
        >
          Gerenciar Faculdades
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Missão, Visão e Valores */}
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-rubik text-lg font-bold text-nuca-primary-dark">
            Missão, Visão e Valores
          </h2>

          <div>
            <label htmlFor="mission" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Missão ({form.mission.length}/500)
            </label>
            <textarea
              id="mission"
              rows={3}
              required
              minLength={10}
              maxLength={500}
              value={form.mission}
              onChange={(e) => setForm({ ...form, mission: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-nuca-primary focus:bg-white focus:ring-2 focus:ring-nuca-primary/20"
            />
          </div>

          <div>
            <label htmlFor="vision" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Visão ({form.vision.length}/500)
            </label>
            <textarea
              id="vision"
              rows={3}
              required
              minLength={10}
              maxLength={500}
              value={form.vision}
              onChange={(e) => setForm({ ...form, vision: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-nuca-primary focus:bg-white focus:ring-2 focus:ring-nuca-primary/20"
            />
          </div>

          <div>
            <span className="mb-2 block text-sm font-semibold text-slate-700">
              Valores ({valueItems.length}/8)
            </span>
            <div className="space-y-2">
              {valueItems.map((item, idx) => (
                <div key={item.id} className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={item.text}
                    onChange={(e) => {
                      const nextText = e.target.value;
                      setValueItems((prev) =>
                        prev.map((entry) =>
                          entry.id === item.id ? { ...entry, text: nextText } : entry,
                        ),
                      );
                    }}
                    className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-nuca-primary focus:bg-white"
                  />
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveValueTag(idx, -1)}
                    aria-label="Mover valor para cima"
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === valueItems.length - 1}
                    onClick={() => moveValueTag(idx, 1)}
                    aria-label="Mover valor para baixo"
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ArrowDown size={15} />
                  </button>
                  <button
                    type="button"
                    disabled={valueItems.length <= 1}
                    onClick={() => removeValueTag(item.id)}
                    aria-label="Remover valor"
                    className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50 disabled:opacity-40"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>

            {valueItems.length < 8 && (
              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  maxLength={80}
                  value={newValueTag}
                  onChange={(e) => setNewValueTag(e.target.value)}
                  placeholder="Adicionar novo valor..."
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-nuca-primary"
                />
                <button
                  type="button"
                  onClick={addValueTag}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-900"
                >
                  <Plus size={15} />
                  Adicionar
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Contato e Números */}
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-rubik text-lg font-bold text-nuca-primary-dark">
            Contato e Indicadores da Rede
          </h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="contactEmail" className="mb-1.5 block text-sm font-semibold text-slate-700">
                E-mail de contato principal
              </label>
              <input
                id="contactEmail"
                type="email"
                required
                maxLength={255}
                value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-nuca-primary focus:bg-white focus:ring-2 focus:ring-nuca-primary/20"
              />
            </div>

            <div>
              <label htmlFor="citiesCount" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Quantidade de cidades
              </label>
              <input
                id="citiesCount"
                type="number"
                min={1}
                max={1000}
                required
                value={form.citiesCount}
                onChange={(e) => setForm({ ...form, citiesCount: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-nuca-primary focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="ejsCount" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Quantidade de EJs (exata)
              </label>
              <input
                id="ejsCount"
                type="number"
                min={1}
                max={5000}
                required
                value={form.ejsCount}
                onChange={(e) => setForm({ ...form, ejsCount: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-nuca-primary focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="federatedEjsLabel" className="mb-1.5 block text-sm font-semibold text-slate-700">
                EJs federadas (ex.: +45)
              </label>
              <input
                id="federatedEjsLabel"
                type="text"
                required
                maxLength={30}
                value={form.federatedEjsLabel}
                onChange={(e) => setForm({ ...form, federatedEjsLabel: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-nuca-primary focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="juniorEntrepreneursLabel" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Empresários Jr (ex.: 1k+)
              </label>
              <input
                id="juniorEntrepreneursLabel"
                type="text"
                required
                maxLength={30}
                value={form.juniorEntrepreneursLabel}
                onChange={(e) => setForm({ ...form, juniorEntrepreneursLabel: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-nuca-primary focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="impactYearsLabel" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Anos de impacto (ex.: +15)
              </label>
              <input
                id="impactYearsLabel"
                type="text"
                required
                maxLength={30}
                value={form.impactYearsLabel}
                onChange={(e) => setForm({ ...form, impactYearsLabel: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-nuca-primary focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="impactProjectsLabel" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Empresas parceiras (ex.: +20)
              </label>
              <input
                id="impactProjectsLabel"
                type="text"
                required
                maxLength={30}
                value={form.impactProjectsLabel}
                onChange={(e) => setForm({ ...form, impactProjectsLabel: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-nuca-primary focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="revenueValue" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Faturamento — valor (ex.: +2,2)
              </label>
              <input
                id="revenueValue"
                type="text"
                required
                maxLength={30}
                value={form.revenueValue}
                onChange={(e) => setForm({ ...form, revenueValue: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-nuca-primary focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="revenueUnit" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Faturamento — unidade
              </label>
              <input
                id="revenueUnit"
                type="text"
                required
                maxLength={60}
                value={form.revenueUnit}
                onChange={(e) => setForm({ ...form, revenueUnit: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-nuca-primary focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="revenueShortLabel" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Faturamento — card curto (ex.: R$ +2,2M)
              </label>
              <input
                id="revenueShortLabel"
                type="text"
                required
                maxLength={40}
                value={form.revenueShortLabel}
                onChange={(e) => setForm({ ...form, revenueShortLabel: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-nuca-primary focus:bg-white"
              />
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-nuca-primary px-6 py-3 text-sm font-bold text-white shadow-md transition-colors hover:bg-nuca-primary-dark disabled:opacity-60"
          >
            <Save size={16} />
            {saving ? 'Salvando...' : 'Salvar Alterações'}
          </button>
        </div>
      </form>
    </div>
  );
}
