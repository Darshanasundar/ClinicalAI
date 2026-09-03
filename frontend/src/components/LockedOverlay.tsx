interface LockedOverlayProps {
  onGoToExecution?: () => void
}

export default function LockedOverlay({ onGoToExecution }: LockedOverlayProps) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '62vh',
      padding: '2rem'
    }}>
      <div style={{
        background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
        border: '1px solid rgba(148, 163, 184, 0.12)',
        borderRadius: '24px',
        padding: '3.5rem 4rem',
        textAlign: 'center',
        maxWidth: '500px',
        width: '100%',
        boxShadow: '0 25px 80px rgba(0,0,0,0.45), 0 0 0 1px rgba(99,102,241,0.08)'
      }}>
        {/* Lock icon circle */}
        <div style={{
          width: '90px',
          height: '90px',
          background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 1.75rem',
          fontSize: '2.75rem',
          boxShadow: '0 10px 40px rgba(79, 70, 229, 0.55)'
        }}>
          🔒
        </div>

        <h2 style={{
          fontSize: '1.65rem',
          fontWeight: 800,
          color: 'white',
          marginBottom: '0.85rem',
          letterSpacing: '-0.02em'
        }}>
          Results Locked
        </h2>

        <p style={{
          color: 'rgba(255,255,255,0.55)',
          lineHeight: 1.8,
          marginBottom: '2rem',
          fontSize: '0.94rem'
        }}>
          Complete{' '}
          <span style={{ color: 'rgba(255,255,255,0.9)', fontWeight: 700 }}>
            Trial Execution (Step 5)
          </span>{' '}
          to unlock endpoint analysis, outcome adjudication, reports, and ML insights for this protocol.
        </p>

        {/* Step indicator */}
        <div style={{
          background: 'rgba(79, 70, 229, 0.14)',
          border: '1px solid rgba(79, 70, 229, 0.3)',
          borderRadius: '12px',
          padding: '0.85rem 1.25rem',
          marginBottom: '2rem',
          display: 'flex',
          gap: '0.75rem',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <span style={{ fontSize: '1.25rem' }}>⏱️</span>
          <span style={{ fontSize: '0.87rem', color: 'rgba(255,255,255,0.7)', fontWeight: 600 }}>
            Step 5: Trial Execution → must be completed first
          </span>
        </div>

        {/* Workflow reminder */}
        <div style={{
          display: 'flex',
          gap: '0.35rem',
          alignItems: 'center',
          justifyContent: 'center',
          flexWrap: 'wrap',
          marginBottom: '2rem'
        }}>
          {['Enrollment', 'Execution ⏱️', 'Endpoints 🔒', 'Outcome 🔒', 'Reports 🔒'].map((step, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <span style={{
                fontSize: '0.72rem',
                padding: '0.2rem 0.6rem',
                borderRadius: '20px',
                background: step.includes('🔒') ? 'rgba(239,68,68,0.15)' : step.includes('⏱️') ? 'rgba(245,158,11,0.2)' : 'rgba(255,255,255,0.08)',
                color: step.includes('🔒') ? '#F87171' : step.includes('⏱️') ? '#FCD34D' : 'rgba(255,255,255,0.55)',
                border: `1px solid ${step.includes('🔒') ? 'rgba(239,68,68,0.2)' : step.includes('⏱️') ? 'rgba(245,158,11,0.3)' : 'rgba(255,255,255,0.1)'}`,
                fontWeight: 600,
                whiteSpace: 'nowrap' as const
              }}>
                {step}
              </span>
              {i < 4 && <span style={{ color: 'rgba(255,255,255,0.2)', fontSize: '0.7rem' }}>→</span>}
            </div>
          ))}
        </div>

        {onGoToExecution && (
          <button
            className="btn btn-primary"
            onClick={onGoToExecution}
            style={{
              width: '100%',
              padding: '0.9rem 1.5rem',
              fontSize: '1rem',
              fontWeight: 700,
              letterSpacing: '-0.01em'
            }}
          >
            Go to Trial Execution →
          </button>
        )}
      </div>
    </div>
  )
}
