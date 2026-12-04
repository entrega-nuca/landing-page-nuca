import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { LogoUploader } from '../components/LogoUploader';
import { ModalDialog } from '../components/ModalDialog';
import { ToastBanner, type ToastMessage } from '../components/ToastBanner';
import { ApiClientError, partnersApi } from '../lib/api';
import type { PartnerItemAdmin } from '../lib/types';

interface PartnerFormState {
  name: string;
  logoUrl: string;
  logoAlt: string;
  websiteUrl: string;
  isActive: boolean;
}

const EMPTY_FORM: PartnerFormState = {
  name: '',
  logoUrl: '',
  logoAlt: '',
  websiteUrl: '',
  isActive: true,
};

export function PartnersPage({ onContentMutated }: { onContentMutated: () => void }) {
  const [items, setItems] = useState<PartnerItemAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PartnerItemAdmin | null>(null);
  const [form, setForm] = useState<PartnerFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<PartnerItemAdmin | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadList = useCallback(async () => {
    try {
      const res = await partnersApi.list();
      setItems(res.items);
    } catch {
      setToast({ type: 'error', text: 'Erro ao carregar parceiros.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  function openCreateModal() {
    setEditingItem(null);
    setForm(EMPTY_FORM);
    setModalError(null);
    setModalOpen(true);
  }

  function openEditModal(item: PartnerItemAdmin) {
    setEditingItem(item);
    setForm({
      name: item.name,
      logoUrl: item.logoUrl,
      logoAlt: item.logoAlt,
      websiteUrl: item.websiteUrl ?? '',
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

    const payload = {
      name: form.name.trim(),
      logoUrl: form.logoUrl.trim(),
      logoAlt: form.logoAlt.trim(),
      websiteUrl: form.websiteUrl.trim() ? form.websiteUrl.trim() : null,
      isActive: form.isActive,
    };

    try {
      if (editingItem) {
        await partnersApi.update(editingItem.id, payload);
        setToast({ type: 'success', text: 'Parceiro atualizado com sucesso.' });
      } else {
        await partnersApi.create({ ...payload, displayOrder: items.length + 1 });
        setToast({ type: 'success', text: 'Parceiro cadastrado com sucesso.' });
      }
      setModalOpen(false);
      await loadList();
      onContentMutated();
    } catch (err) {
      setModalError(err instanceof ApiClientError ? err.message : 'Erro ao salvar parceiro.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(item: PartnerItemAdmin) {
    try {
      await partnersApi.update(item.id, { isActive: !item.isActive });
      await loadList();
      onContentMutated();
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Erro ao alterar status.',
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
      const res = await partnersApi.reorder(reordered.map((p) => p.id));
      setItems(res.items);
      onContentMutated();
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Erro ao reordenar parceiros.',
      });
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await partnersApi.delete(deleteTarget.id);
      setDeleteTarget(null);
      setToast({ type: 'success', text: 'Parceiro removido.' });
      await loadList();
      onContentMutated();
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Erro ao excluir parceiro.',
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-rubik text-2xl font-bold text-nuca-primary-dark">
            Empresas Parceiras
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Cadastre, reordene ou substitua os logotipos das empresas parceiras exibidas na seção Nossos Parceiros.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-nuca-primary px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-nuca-primary-dark"
        >
          <Plus size={16} />
          Novo Parceiro
        </button>
      </div>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          Nenhum parceiro cadastrado ainda.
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
                  <div className="flex h-14 w-24 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-2">
                    <img
                      src={item.logoUrl}
                      alt={item.logoAlt}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-rubik text-base font-bold text-nuca-primary-dark">
                        {item.name}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          item.isActive
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {item.isActive ? 'Ativo' : 'Inativo'}
                      </span>
                    </div>
                    {item.websiteUrl && (
                      <a
                        href={item.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-0.5 inline-flex items-center gap-1 text-xs text-nuca-primary hover:underline"
                      >
                        {item.websiteUrl}
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => void handleMove(idx, -1)}
                    aria-label={`Subir ${item.name}`}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === items.length - 1}
                    onClick={() => void handleMove(idx, 1)}
                    aria-label={`Descer ${item.name}`}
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
                    aria-label={`Editar ${item.name}`}
                    className="rounded-lg border border-slate-200 p-2 text-nuca-primary hover:bg-nuca-primary/5"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Excluir ${item.name}`}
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
        title={editingItem ? `Editar ${editingItem.name}` : 'Novo Parceiro'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="partner-name" className="mb-1 block text-sm font-semibold text-slate-700">
              Nome da empresa parceira
            </label>
            <input
              id="partner-name"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ex.: Bosch"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-nuca-primary"
            />
          </div>

          <LogoUploader
            folder="partners"
            value={form.logoUrl}
            onChange={(logoUrl) => setForm({ ...form, logoUrl })}
          />

          <div>
            <label htmlFor="partner-alt" className="mb-1 block text-sm font-semibold text-slate-700">
              Texto alternativo (SEO / Acessibilidade)
            </label>
            <input
              id="partner-alt"
              type="text"
              required
              minLength={3}
              maxLength={180}
              value={form.logoAlt}
              onChange={(e) => setForm({ ...form, logoAlt: e.target.value })}
              placeholder="Logo da empresa parceira"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-nuca-primary"
            />
          </div>

          <div>
            <label htmlFor="partner-url" className="mb-1 block text-sm font-semibold text-slate-700">
              Site oficial (opcional — somente https://)
            </label>
            <input
              id="partner-url"
              type="url"
              value={form.websiteUrl}
              onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })}
              placeholder="https://www.empresa.com.br"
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
            Exibir este parceiro no site público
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
        title="Excluir Parceiro"
        description={`Tem certeza que deseja excluir o parceiro "${deleteTarget?.name ?? ''}"?`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
