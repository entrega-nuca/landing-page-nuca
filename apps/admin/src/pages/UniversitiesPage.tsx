import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { LogoUploader } from '../components/LogoUploader';
import { ModalDialog } from '../components/ModalDialog';
import { ToastBanner, type ToastMessage } from '../components/ToastBanner';
import { ApiClientError, universitiesApi } from '../lib/api';
import { slugifyText } from '../lib/format';
import type { UniversityItemAdmin } from '../lib/types';

interface UniversityFormState {
  shortName: string;
  slug: string;
  fullName: string;
  logoUrl: string;
  logoAlt: string;
  isActive: boolean;
}

const EMPTY_FORM: UniversityFormState = {
  shortName: '',
  slug: '',
  fullName: '',
  logoUrl: '',
  logoAlt: '',
  isActive: true,
};

export function UniversitiesPage({ onContentMutated }: { onContentMutated: () => void }) {
  const [items, setItems] = useState<UniversityItemAdmin[]>([]);
  const [institutionsCount, setInstitutionsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<UniversityItemAdmin | null>(null);
  const [slugEditedManually, setSlugEditedManually] = useState(false);
  const [form, setForm] = useState<UniversityFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<UniversityItemAdmin | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadList = useCallback(async () => {
    try {
      const res = await universitiesApi.list();
      setItems(res.items);
      setInstitutionsCount(res.institutionsCount);
    } catch {
      setToast({ type: 'error', text: 'Erro ao carregar faculdades parceiras.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  function openCreateModal() {
    setEditingItem(null);
    setSlugEditedManually(false);
    setForm(EMPTY_FORM);
    setModalError(null);
    setModalOpen(true);
  }

  function openEditModal(item: UniversityItemAdmin) {
    setEditingItem(item);
    setSlugEditedManually(true);
    setForm({
      shortName: item.shortName,
      slug: item.slug,
      fullName: item.fullName,
      logoUrl: item.logoUrl,
      logoAlt: item.logoAlt,
      isActive: item.isActive,
    });
    setModalError(null);
    setModalOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setModalError(null);
    setToast(null);

    try {
      if (editingItem) {
        const res = await universitiesApi.update(editingItem.id, form);
        setInstitutionsCount(res.institutionsCount);
        setToast({ type: 'success', text: 'Faculdade atualizada com sucesso.' });
      } else {
        const res = await universitiesApi.create({
          ...form,
          displayOrder: items.length + 1,
        });
        setInstitutionsCount(res.institutionsCount);
        setToast({ type: 'success', text: 'Faculdade cadastrada com sucesso.' });
      }
      setModalOpen(false);
      await loadList();
      onContentMutated();
    } catch (err) {
      setModalError(err instanceof ApiClientError ? err.message : 'Erro ao salvar faculdade.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(item: UniversityItemAdmin) {
    try {
      const res = await universitiesApi.update(item.id, { isActive: !item.isActive });
      setInstitutionsCount(res.institutionsCount);
      await loadList();
      onContentMutated();
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Erro ao atualizar status.',
      });
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const reordered = [...items];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved!);

    try {
      const res = await universitiesApi.reorder(reordered.map((u) => u.id));
      setItems(res.items);
      onContentMutated();
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Erro ao reordenar.',
      });
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await universitiesApi.delete(deleteTarget.id);
      setInstitutionsCount(res.institutionsCount);
      setDeleteTarget(null);
      setToast({ type: 'success', text: 'Faculdade removida.' });
      await loadList();
      onContentMutated();
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Erro ao excluir faculdade.',
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-rubik text-2xl font-bold text-nuca-primary-dark">
              Faculdades Parceiras
            </h1>
            <span className="rounded-full bg-nuca-secondary/15 px-3 py-1 text-xs font-bold text-nuca-secondary">
              {institutionsCount} {institutionsCount === 1 ? 'IES ativa' : 'IES ativas'}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            As faculdades ativas definem automaticamente o número de instituições exibido no site e nos dados estruturados.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-nuca-primary px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-nuca-primary-dark"
        >
          <Plus size={16} />
          Nova Faculdade
        </button>
      </div>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          Nenhuma faculdade cadastrada ainda.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="divide-y divide-slate-100">
            {items.map((item, idx) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-2">
                    <img
                      src={item.logoUrl}
                      alt={item.logoAlt}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-rubik text-base font-bold text-nuca-primary-dark">
                        {item.shortName}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">
                        {item.slug}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          item.isActive
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {item.isActive ? 'Ativa' : 'Inativa'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm text-slate-600">{item.fullName}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => void handleMove(idx, -1)}
                    aria-label={`Subir ${item.shortName}`}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === items.length - 1}
                    onClick={() => void handleMove(idx, 1)}
                    aria-label={`Descer ${item.shortName}`}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ArrowDown size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleActive(item)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {item.isActive ? 'Desativar' : 'Ativar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    aria-label={`Editar ${item.shortName}`}
                    className="rounded-lg border border-slate-200 p-2 text-nuca-primary hover:bg-nuca-primary/5"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Excluir ${item.shortName}`}
                    className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <ModalDialog
        open={modalOpen}
        title={editingItem ? `Editar ${editingItem.shortName}` : 'Nova Faculdade Parceira'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="uni-short" className="mb-1 block text-sm font-semibold text-slate-700">
                Sigla / Nome curto
              </label>
              <input
                id="uni-short"
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={form.shortName}
                onChange={(e) => {
                  const nextShort = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    shortName: nextShort,
                    ...(slugEditedManually ? {} : { slug: slugifyText(nextShort) }),
                  }));
                }}
                placeholder="Ex.: UNICAMP"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-nuca-primary"
              />
            </div>

            <div>
              <label htmlFor="uni-slug" className="mb-1 block text-sm font-semibold text-slate-700">
                Slug (identificador)
              </label>
              <input
                id="uni-slug"
                type="text"
                required
                minLength={2}
                maxLength={60}
                pattern="^[a-z0-9-]+$"
                value={form.slug}
                onChange={(e) => {
                  setSlugEditedManually(true);
                  setForm({ ...form, slug: e.target.value.toLowerCase() });
                }}
                placeholder="unicamp"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm outline-none focus:border-nuca-primary"
              />
            </div>
          </div>

          <div>
            <label htmlFor="uni-full" className="mb-1 block text-sm font-semibold text-slate-700">
              Nome completo da instituição
            </label>
            <input
              id="uni-full"
              type="text"
              required
              minLength={3}
              maxLength={180}
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="Universidade Estadual de Campinas"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-nuca-primary"
            />
          </div>

          <LogoUploader
            folder="universities"
            value={form.logoUrl}
            onChange={(logoUrl) => setForm({ ...form, logoUrl })}
          />

          <div>
            <label htmlFor="uni-alt" className="mb-1 block text-sm font-semibold text-slate-700">
              Texto alternativo (SEO / Acessibilidade)
            </label>
            <input
              id="uni-alt"
              type="text"
              required
              minLength={3}
              maxLength={180}
              value={form.logoAlt}
              onChange={(e) => setForm({ ...form, logoAlt: e.target.value })}
              placeholder="Logo da Universidade Estadual de Campinas (UNICAMP)"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-nuca-primary"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-nuca-primary"
            />
            Exibir esta faculdade no site (contabiliza nas IES ativas)
          </label>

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
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-nuca-primary px-5 py-2 text-sm font-bold text-white hover:bg-nuca-primary-dark disabled:opacity-60"
            >
              {saving ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Excluir Faculdade"
        description={`Tem certeza que deseja excluir "${deleteTarget?.shortName ?? ''}"? A contagem automática de instituições de ensino será atualizada.`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
