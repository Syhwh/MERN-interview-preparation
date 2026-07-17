import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'

export interface ModalProps {
  open: boolean
  onClose: () => void
  children: ReactNode
}

export function Modal({ open, onClose, children }: ModalProps): ReactNode {
  const contentRef = useRef<HTMLDivElement>(null)

  // Focus management: on open, remember what was focused and move focus into the
  // dialog; on close (cleanup), restore focus to that element.
  useEffect(() => {
    if (!open) return
    const trigger = document.activeElement as HTMLElement | null
    contentRef.current?.focus()
    return () => {
      trigger?.focus?.()
    }
  }, [open])

  // Close on Escape. Listener lives on document so it fires regardless of where
  // focus is, and is torn down when the modal closes.
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div
      data-testid="backdrop"
      // Close only when the backdrop itself is clicked — a click that bubbled up
      // from the content has a different target and is ignored.
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div ref={contentRef} role="dialog" aria-modal="true" tabIndex={-1}>
        {children}
      </div>
    </div>,
    document.body,
  )
}
