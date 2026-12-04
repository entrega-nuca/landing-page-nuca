import { useEffect, useId, useRef, type PointerEvent, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalDialogProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  maxWidthClass?: string;
  preventBackdropClose?: boolean;
}

function isOutsideDialogBounds(event: PointerEvent<HTMLDialogElement>, dialog: HTMLDialogElement): boolean {
  const rect = dialog.getBoundingClientRect();
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
}

export function ModalDialog({
  open,
  title,
  onClose,
  children,
  maxWidthClass = 'max-w-xl',
  preventBackdropClose = false,
}: ModalDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOnBackdropRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(event) => {
        if (preventBackdropClose) {
          event.preventDefault();
        }
      }}
      onPointerDown={(event) => {
        if (preventBackdropClose || !event.isPrimary) {
          pressedOnBackdropRef.current = false;
          return;
        }
        const dialog = dialogRef.current;
        pressedOnBackdropRef.current =
          Boolean(dialog) &&
          event.target === dialog &&
          isOutsideDialogBounds(event, dialog!);
      }}
      onPointerUp={(event) => {
        const shouldClose = pressedOnBackdropRef.current;
        pressedOnBackdropRef.current = false;
        if (!shouldClose || preventBackdropClose || !event.isPrimary) return;

        const dialog = dialogRef.current;
        if (dialog && event.target === dialog && isOutsideDialogBounds(event, dialog)) {
          onClose();
        }
      }}
      className={`m-auto w-[calc(100%-2rem)] ${maxWidthClass} rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl max-h-[90vh]`}
    >
      <div className="flex max-h-[90vh] w-full flex-col">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h1 id={titleId} className="font-rubik text-lg font-bold text-nuca-primary-dark">
            {title}
          </h1>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
          >
            <X size={20} />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </dialog>
  );
}
