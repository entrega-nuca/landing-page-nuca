import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ModalDialog } from '../components/ModalDialog';
import { ToastBanner, type ToastMessage } from '../components/ToastBanner';
import { ApiClientError, faqApi } from '../lib/api';
import type { FaqItemAdmin } from '../lib/types';

interface FaqFormState {
  question: string;
  answer: string;
  isActive: boolean;
}

const EMPTY_FORM: FaqFormState = {
  question: '',
  answer: '',
  isActive: true,
};

export function FaqPage({ onContentMutated }: { onContentMutated: () => void }) {
  const [items, setItems] = useState<FaqItemAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<FaqItemAdmin | null>(null);
  const [form, setForm] = useState<FaqFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<FaqItemAdmin | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadList = useCallback(async () => {
    try {
      const res = await faqApi.list();
      setItems(res.items);
    } catch {
      setToast({ type: 'error', text: 'Erro ao carregar perguntas frequentes.' });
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

  function openEditModal(item: FaqItemAdmin) {
    setEditingItem(item);
    setForm({
      question: item.question,
      answer: item.answer,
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
        await faqApi.update(editingItem.id, form);
        setToast({ type: 'success', text: 'Pergunta atualizada com sucesso.' });
      } else {
        await faqApi.create({ ...form, displayOrder: items.length + 1 });
        setToast({ type: 'success', text: 'Pergunta adicionada com sucesso.' });
      }
      setModalOpen(false);
      await loadList();
      onContentMutated();
    } catch (err) {
      setModalError(err instanceof ApiClientError ? err.message : 'Erro ao salvar pergunta.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(item: FaqItemAdmin) {
    try {
      await faqApi.update(item.id, { isActive: !item.isActive });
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
      const res = await faqApi.reorder(reordered.map((f) => f.id));
      setItems(res.items);
      onContentMutated();
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Erro ao reordenar perguntas.',
      });
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await faqApi.delete(deleteTarget.id);
      setDeleteTarget(null);
      setToast({ type: 'success', text: 'Pergunta excluída.' });
      await loadList();
      onContentMutated();
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Erro ao excluir pergunta.',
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
            SAC / Perguntas Frequentes
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Mantenha as respostas em texto simples: elas são publicadas na seção FAQ da Home e nos dados estruturados (`FAQPage`) do Google.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-nuca-primary px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-nuca-primary-dark"
        >
          <Plus size={16} />
          Nova Pergunta
        </button>
      </div>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          Nenhuma pergunta cadastrada ainda.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">
                      #{idx + 1}
                    </span>
                    <h2 className="font-rubik text-base font-bold text-nuca-primary-dark">
                      {item.question}
                    </h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        item.isActive
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {item.isActive ? 'Ativa' : 'Oculta'}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-600">{item.answer}</p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => void handleMove(idx, -1)}
                    aria-label="Mover pergunta para cima"
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === items.length - 1}
                    onClick={() => void handleMove(idx, 1)}
                    aria-label="Mover pergunta para baixo"
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ArrowDown size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleActive(item)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {item.isActive ? 'Ocultar' : 'Ativar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    aria-label="Editar pergunta"
                    className="rounded-lg border border-slate-200 p-2 text-nuca-primary hover:bg-nuca-primary/5"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    aria-label="Excluir pergunta"
                    className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ModalDialog
        open={modalOpen}
        title={editingItem ? 'Editar Pergunta Frequente' : 'Nova Pergunta Frequente'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="faq-q" className="mb-1 block text-sm font-semibold text-slate-700">
              Pergunta ({form.question.length}/255)
            </label>
            <input
              id="faq-q"
              type="text"
              required
              minLength={5}
              maxLength={255}
              value={form.question}
              onChange={(e) => setForm({ ...form, question: e.target.value })}
              placeholder="Ex.: Como contratar uma empresa júnior em Campinas?"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-nuca-primary"
            />
          </div>

          <div>
            <label htmlFor="faq-a" className="mb-1 block text-sm font-semibold text-slate-700">
              Resposta em texto simples ({form.answer.length}/2000)
            </label>
            <textarea
              id="faq-a"
              rows={5}
              required
              minLength={10}
              maxLength={2000}
              value={form.answer}
              onChange={(e) => setForm({ ...form, answer: e.target.value })}
              placeholder="Escreva uma resposta clara sem tags HTML..."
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
            Publicar esta pergunta no site e no Schema.org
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
        title="Excluir Pergunta"
        description={`Deseja remover a pergunta "${deleteTarget?.question ?? ''}"?`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
