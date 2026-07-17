import type { ReactNode } from 'react'

export interface ModalProps {
  /** Whether the modal is shown. When false, the component renders nothing. */
  open: boolean
  /** Called when the user requests to close (Escape or backdrop click). */
  onClose: () => void
  children: ReactNode
}

/**
 * An accessible modal dialog rendered through a portal into `document.body`.
 * Closed → renders null. Open → a backdrop + a `role="dialog"` /
 * `aria-modal="true"` content box. Closes on Escape and on backdrop click (but
 * not content click), moves focus into the dialog on open, and restores focus to
 * the previously focused element on close. See README.md for the contract.
 */
export function Modal(_props: ModalProps): ReactNode {
  throw new Error('Not implemented')
}
