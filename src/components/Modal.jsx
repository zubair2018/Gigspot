import { useEffect } from 'react'

export default function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = event => event.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="mk-modal-bg" onMouseDown={event => event.target === event.currentTarget && onClose()}>
      <div className="mk-modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="mk-modal-head">
          <h3>{title}</h3>
          <button type="button" className="mk-link-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}