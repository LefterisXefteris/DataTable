/**
 * useModal Hook
 *
 * A reusable hook for managing modal state (open/close).
 * Use this instead of creating useState for every modal.
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const modal = useModal();
 *
 *   return (
 *     <>
 *       <button onClick={modal.open}>Open Modal</button>
 *
 *       {modal.isOpen && (
 *         <Modal onClose={modal.close}>
 *           <p>Modal content</p>
 *         </Modal>
 *       )}
 *     </>
 *   );
 * }
 * ```
 */

import { useCallback, useState } from 'react';

export type UseModalReturn = {
  /** Whether the modal is currently open */
  isOpen: boolean;
  /** Opens the modal */
  open: () => void;
  /** Closes the modal */
  close: () => void;
  /** Toggles the modal open/closed */
  toggle: () => void;
};

/**
 * Hook for managing modal open/close state
 *
 * @param defaultOpen - Whether modal should be open initially (default: false)
 * @returns Modal state and control functions
 */
export function useModal(defaultOpen = false): UseModalReturn {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const open = useCallback(() => {
    setIsOpen(true);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
  }, []);

  const toggle = useCallback(() => {
    setIsOpen(prev => !prev);
  }, []);

  return {
    isOpen,
    open,
    close,
    toggle,
  };
}
