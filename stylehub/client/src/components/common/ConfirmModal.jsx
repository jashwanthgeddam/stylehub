import { X } from 'lucide-react';

const ConfirmModal = ({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="bg-white w-full max-w-md p-7 shadow-2xl border border-beige-200 animate-fade-in">
        <div className="flex items-start justify-between gap-4 mb-4">
          <h3 id="confirm-modal-title" className="font-serif text-2xl text-obsidian">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-neutral-400 hover:text-obsidian transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-sm text-neutral-600 leading-relaxed mb-7">{message}</p>
        <div className="flex items-center justify-end gap-3">
          <button type="button" onClick={onClose} className="btn-outline py-2.5 px-5">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`inline-flex items-center justify-center px-5 py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-white transition-colors ${
              destructive
                ? 'bg-rose-700 hover:bg-rose-800'
                : 'bg-obsidian hover:bg-charcoal'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
