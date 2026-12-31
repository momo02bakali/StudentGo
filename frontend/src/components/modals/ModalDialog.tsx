import { useEffect } from 'react';

interface ModalDialogProps {
  maxWidth?: string;
  ariaLabel?: string;
  onClose: () => void;
  children: React.ReactNode;
}

export function ModalDialog({
  maxWidth = '600px',
  ariaLabel,
  onClose,
  children
}: ModalDialogProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-content" style={{ maxWidth }}>
        <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Fermer">
          ✕
        </button>
        {children}
      </div>
    </div>
  );
}
