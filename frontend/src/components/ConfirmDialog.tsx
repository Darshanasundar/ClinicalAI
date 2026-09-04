interface Props {
  isOpen: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void
  onCancel: () => void
  variant?: 'danger' | 'warning' | 'info'
}

/**
 * ConfirmDialog — Accessible confirmation modal for irreversible workflow actions.
 * Keyboard trap: Escape closes, Enter confirms.
 */
export default function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  variant = 'warning',
}: Props) {
  if (!isOpen) return null

  const colors = {
    danger: { bg: '#FEF2F2', border: '#FECACA', btn: '#DC2626', title: '#991B1B' },
    warning: { bg: '#FFFBEB', border: '#FDE68A', btn: '#D97706', title: '#92400E' },
    info: { bg: '#EFF6FF', border: '#BFDBFE', btn: '#2563EB', title: '#1E3A5F' },
  }[variant]

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-message"
      style={{
        position: 'fixed', inset: 0,
        background: 'rgba(15,23,42,0.6)',
        backdropFilter: 'blur(4px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 2000, padding: '1rem',
      }}
      onKeyDown={e => {
        if (e.key === 'Escape') onCancel()
        if (e.key === 'Enter') onConfirm()
      }}
    >
      <div style={{
        background: colors.bg,
        border: `1px solid ${colors.border}`,
        borderRadius: '16px',
        padding: '2rem',
        maxWidth: '440px', width: '100%',
        boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
      }}>
        <h2
          id="confirm-dialog-title"
          style={{ fontSize: '1.1rem', fontWeight: 800, color: colors.title, marginBottom: '0.75rem' }}
        >
          {title}
        </h2>
        <p
          id="confirm-dialog-message"
          style={{ fontSize: '0.9rem', color: colors.title, lineHeight: 1.6, marginBottom: '1.5rem' }}
        >
          {message}
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          <button
            className="btn btn-secondary"
            onClick={onCancel}
            aria-label={cancelLabel}
          >
            {cancelLabel}
          </button>
          <button
            className="btn btn-primary"
            onClick={onConfirm}
            autoFocus
            aria-label={confirmLabel}
            style={{ background: colors.btn, borderColor: colors.btn }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
