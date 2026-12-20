import { useRef, type ReactNode } from 'react';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  children: ReactNode;
  className?: string;
  variant?: 'center' | 'sheet' | 'drawer' | 'plain';
}

/**
 * Shared accessible overlay. Handles Escape, backdrop click, focus trapping,
 * focus restoration and background scroll locking.
 */
export function Modal({
  open,
  onClose,
  labelledBy,
  children,
  className = '',
  variant = 'center',
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  useFocusTrap(panelRef, open, onClose);
  useBodyScrollLock(open);

  if (!open) return null;

  return (
    <div
      className={`overlay overlay--${variant}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className={`modal-panel ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
      >
        {children}
      </div>
    </div>
  );
}
