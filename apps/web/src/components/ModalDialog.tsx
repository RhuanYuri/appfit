import { X } from 'lucide-react';
import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export function ModalDialog({ open, onClose, title, children }: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    } else if (!open && dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, [open]);

  if (!open) return null;

  const dialogNode = (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.stopPropagation();
      }}
      onClose={(e) => {
        e.stopPropagation();
        if (dialogRef.current) dialogRef.current.returnValue = '';
        onClose();
      }}
      className="m-auto p-0"
    >
      <div className="flex items-center justify-between border-b border-[var(--pf-border)] px-6 py-4">
        <h1 id={titleId} className="text-lg font-semibold">
          {title}
        </h1>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar janela"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-[var(--pf-surface-alt)]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <div className="max-h-[78vh] overflow-y-auto px-6 py-5">{children}</div>
    </dialog>
  );

  if (typeof document !== 'undefined') {
    return createPortal(dialogNode, document.body);
  }
  return dialogNode;
}
