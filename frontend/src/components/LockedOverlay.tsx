export interface LockedOverlayProps {
  currentStageNumber?: number
  currentStageName?: string
  prerequisiteStageNumber?: number
  prerequisiteStageName?: string
  prerequisiteActionDescription?: string
  onNavigateToPrerequisite?: () => void
  completedStages?: {
    matching?: boolean
    review?: boolean
    enrollment?: boolean
    execution?: boolean
    endpoints?: boolean
    outcome?: boolean
    reports?: boolean
  }
  onGoToExecution?: () => void
}

const ALL_STEPS = [
  { num: 1, id: 'volunteers', label: 'Volunteers' },
  { num: 2, id: 'matching', label: 'Matching' },
  { num: 3, id: 'review', label: 'Review' },
  { num: 4, id: 'enrollment', label: 'Enrollment' },
  { num: 5, id: 'execution', label: 'Execution' },
  { num: 6, id: 'endpoints', label: 'Endpoints' },
  { num: 7, id: 'outcome', label: 'Outcome' },
  { num: 8, id: 'reports', label: 'Reports' },
  { num: 9, id: 'ml_research', label: 'ML Research' },
]

export default function LockedOverlay({
  currentStageNumber = 6,
  currentStageName = 'Endpoint Analysis',
  prerequisiteStageNumber = 5,
  prerequisiteStageName = 'Trial Execution',
  prerequisiteActionDescription = 'the trial execution protocol is completed',
  onNavigateToPrerequisite,
  onGoToExecution,
}: LockedOverlayProps) {
  const handleNavigate = onNavigateToPrerequisite || onGoToExecution

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '68vh',
      padding: '2rem'
    }}>
      <div style={{
        background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
        border: '1px solid rgba(148, 163, 184, 0.16)',
        borderRadius: '24px',
        padding: '3.5rem 3.5rem',
        textAlign: 'center',
        maxWidth: '680px',
        width: '100%',
        boxShadow: '0 25px 80px rgba(0,0,0,0.45), 0 0 0 1px rgba(99,102,241,0.12)'
      }}>
        {/* Lock icon circle */}
        <div style={{
          width: '88px',
          height: '88px',
          background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 1.5rem',
          fontSize: '2.6rem',
          boxShadow: '0 10px 40px rgba(79, 70, 229, 0.55)'
        }}>
          🔒
        </div>

        <div style={{
          display: 'inline-block',
          fontSize: '0.78rem',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          padding: '0.3rem 0.8rem',
          borderRadius: '20px',
          background: 'rgba(239, 68, 68, 0.16)',
          color: '#F87171',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          marginBottom: '0.75rem'
        }}>
          Sequential Workflow Gated
        </div>

        <h2 style={{
          fontSize: '1.75rem',
          fontWeight: 800,
          color: 'white',
          marginBottom: '0.75rem',
          letterSpacing: '-0.02em'
        }}>
          Stage {currentStageNumber}: {currentStageName} is Locked
        </h2>

        <p style={{
          color: 'rgba(255,255,255,0.65)',
          lineHeight: 1.75,
          marginBottom: '1.75rem',
          fontSize: '0.95rem'
        }}>
          This stage's details and clinical records will appear only after{' '}
          <strong style={{ color: '#FCD34D' }}>
            Stage {prerequisiteStageNumber}: {prerequisiteStageName}
          </strong>{' '}
          has been completed. The trial must be sequentially executed to generate authentic protocol data.
        </p>

        {/* Required Step Callout Box */}
        <div style={{
          background: 'rgba(79, 70, 229, 0.14)',
          border: '1px solid rgba(79, 70, 229, 0.35)',
          borderRadius: '14px',
          padding: '1rem 1.25rem',
          marginBottom: '2rem',
          textAlign: 'left',
          display: 'flex',
          gap: '0.9rem',
          alignItems: 'flex-start'
        }}>
          <span style={{ fontSize: '1.5rem', marginTop: '0.1rem' }}>⏱️</span>
          <div>
            <div style={{ fontSize: '0.9rem', color: 'white', fontWeight: 700 }}>
              Prerequisite Stage Required: Stage {prerequisiteStageNumber} ({prerequisiteStageName})
            </div>
            <div style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.7)', marginTop: '0.2rem' }}>
              Action needed: Complete {prerequisiteActionDescription} to unlock Stage {currentStageNumber}.
            </div>
          </div>
        </div>

        {/* Sequential 9-Stage Tracker */}
        <div style={{ marginBottom: '2.25rem' }}>
          <div style={{
            fontSize: '0.75rem',
            color: 'rgba(255,255,255,0.4)',
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            marginBottom: '0.75rem',
            fontWeight: 600
          }}>
            Trial Progression Pipeline
          </div>
          <div style={{
            display: 'flex',
            gap: '0.35rem',
            alignItems: 'center',
            justifyContent: 'center',
            flexWrap: 'wrap'
          }}>
            {ALL_STEPS.map((s, i) => {
              const isPast = s.num < prerequisiteStageNumber
              const isPrereq = s.num === prerequisiteStageNumber
              const isCurrent = s.num === currentStageNumber

              let bg = 'rgba(255,255,255,0.06)'
              let color = 'rgba(255,255,255,0.4)'
              let border = '1px solid rgba(255,255,255,0.1)'
              let icon = '🔒'

              if (isPast) {
                bg = 'rgba(16, 185, 129, 0.15)'
                color = '#34D399'
                border = '1px solid rgba(16, 185, 129, 0.3)'
                icon = '✓'
              } else if (isPrereq) {
                bg = 'rgba(245, 158, 11, 0.2)'
                color = '#FCD34D'
                border = '1px solid rgba(245, 158, 11, 0.45)'
                icon = '⏱️'
              } else if (isCurrent) {
                bg = 'rgba(239, 68, 68, 0.2)'
                color = '#F87171'
                border = '1px solid rgba(239, 68, 68, 0.4)'
                icon = '🔒'
              }

              return (
                <div key={s.num} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span style={{
                    fontSize: '0.72rem',
                    padding: '0.25rem 0.55rem',
                    borderRadius: '20px',
                    background: bg,
                    color: color,
                    border: border,
                    fontWeight: 700,
                    whiteSpace: 'nowrap'
                  }}>
                    {icon} {s.num}. {s.label}
                  </span>
                  {i < ALL_STEPS.length - 1 && (
                    <span style={{ color: 'rgba(255,255,255,0.2)', fontSize: '0.65rem' }}>→</span>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Action button */}
        {handleNavigate && (
          <button
            className="btn btn-primary"
            onClick={handleNavigate}
            style={{
              width: '100%',
              padding: '0.95rem 1.75rem',
              fontSize: '1.02rem',
              fontWeight: 700,
              letterSpacing: '-0.01em',
              background: 'linear-gradient(135deg, #4F46E5 0%, #6366F1 100%)',
              boxShadow: '0 8px 24px rgba(79, 70, 229, 0.4)'
            }}
          >
            Go to Stage {prerequisiteStageNumber}: {prerequisiteStageName} →
          </button>
        )}
      </div>
    </div>
  )
}

