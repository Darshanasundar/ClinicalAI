import { useState, useEffect } from 'react'

export interface CommunicationEntry {
  id: string
  trial_id: string
  patient_id: string
  message_type: 'CONSENT_REQUEST' | 'FOLLOW_UP_REMINDER' | 'TRIAL_UPDATE' | string
  message_text: string
  status: string
  response_status: 'PENDING' | 'CONSENTED' | 'DECLINED' | 'NO_RESPONSE' | string
  response_note: string | null
  sent_at: string
  responded_at: string | null
}

interface Props {
  patientId?: string
  trialId: string
  patientName?: string
  onClose?: () => void
  isStandalonePage?: boolean
}

const MESSAGE_TEMPLATES: Record<string, string> = {
  CONSENT_REQUEST:
    'Dear Participant, you have been identified as potentially eligible for clinical trial protocol {TRIAL_ID}. Please review the institutional informed consent dossier. A clinical investigator will contact you to answer all questions and confirm formal consent.',
  FOLLOW_UP_REMINDER:
    'Dear Participant, this is a scheduled reminder regarding your upcoming protocol milestone visit for clinical trial {TRIAL_ID}. Please ensure adherence to any fasting or morning study medication instructions.',
  TRIAL_UPDATE:
    'Notice to Participant for clinical trial {TRIAL_ID}: Please review updated investigator site operating hours and clinical monitoring contact guidelines.'
}

export default function PatientCommunicationLog({
  patientId: initialPatientId,
  trialId,
  patientName,
  onClose,
  isStandalonePage = false
}: Props) {
  const [activePatientId, setActivePatientId] = useState<string>(initialPatientId || 'DM006')
  const [communications, setCommunications] = useState<CommunicationEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Send message form state
  const [showSendForm, setShowSendForm] = useState(false)
  const [messageType, setMessageType] = useState<'CONSENT_REQUEST' | 'FOLLOW_UP_REMINDER' | 'TRIAL_UPDATE'>('CONSENT_REQUEST')
  const [messageText, setMessageText] = useState(
    MESSAGE_TEMPLATES['CONSENT_REQUEST'].replace('{TRIAL_ID}', trialId)
  )
  const [sending, setSending] = useState(false)
  const [sendSuccess, setSendSuccess] = useState<string | null>(null)

  // Log response modal state
  const [activeRespondEntry, setActiveRespondEntry] = useState<CommunicationEntry | null>(null)
  const [responseStatus, setResponseStatus] = useState<'CONSENTED' | 'DECLINED' | 'NO_RESPONSE'>('CONSENTED')
  const [responseNote, setResponseNote] = useState('Verbally confirmed by participant during telephone consultation.')
  const [savingResponse, setSavingResponse] = useState(false)

  // Search for standalone patient directory
  const [patientInput, setPatientInput] = useState(activePatientId)

  // Update template whenever messageType or trialId changes
  const handleTypeChange = (newType: 'CONSENT_REQUEST' | 'FOLLOW_UP_REMINDER' | 'TRIAL_UPDATE') => {
    setMessageType(newType)
    setMessageText(MESSAGE_TEMPLATES[newType].replace('{TRIAL_ID}', trialId))
  }

  const fetchCommunications = async (pid: string) => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/communications/${encodeURIComponent(pid)}`)
      if (!res.ok) {
        throw new Error(`Server returned HTTP ${res.status}`)
      }
      const data = await res.json()
      setCommunications(data)
    } catch (err: any) {
      console.error('Failed to load communications:', err)
      setError(err.message || 'Unable to fetch communication records')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (activePatientId) {
      fetchCommunications(activePatientId)
    }
  }, [activePatientId])

  useEffect(() => {
    if (initialPatientId && initialPatientId !== activePatientId) {
      setActivePatientId(initialPatientId)
      setPatientInput(initialPatientId)
    }
  }, [initialPatientId])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!messageText.trim()) return
    setSending(true)
    try {
      const res = await fetch('/api/communications/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trial_id: trialId,
          patient_id: activePatientId,
          message_type: messageType,
          message_text: messageText.trim()
        })
      })
      if (!res.ok) {
        throw new Error(`Failed to transmit message: HTTP ${res.status}`)
      }
      setSendSuccess('✓ Communication logged and transmitted successfully.')
      setTimeout(() => setSendSuccess(null), 4000)
      setShowSendForm(false)
      fetchCommunications(activePatientId)
    } catch (err: any) {
      alert(`Send Error: ${err.message}`)
    } finally {
      setSending(false)
    }
  }

  const handleSaveResponse = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeRespondEntry) return
    setSavingResponse(true)
    try {
      const res = await fetch('/api/communications/respond', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          communication_id: activeRespondEntry.id,
          response_status: responseStatus,
          response_note: responseNote.trim() || null
        })
      })
      if (!res.ok) {
        throw new Error(`Failed to log response: HTTP ${res.status}`)
      }
      setActiveRespondEntry(null)
      fetchCommunications(activePatientId)
    } catch (err: any) {
      alert(`Error saving response: ${err.message}`)
    } finally {
      setSavingResponse(false)
    }
  }

  const content = (
    <div className="communication-log-container">
      {/* Honesty / Accuracy Label Banner */}
      <div
        className="card"
        style={{
          background: 'var(--accent-blue-subtle)',
          borderColor: 'var(--accent-blue-border)',
          padding: '0.85rem 1.15rem',
          marginBottom: '1.25rem',
          borderRadius: '8px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem' }}>
          <span style={{ fontSize: '1.2rem', color: 'var(--accent-blue)' }}>ℹ</span>
          <div>
            <div style={{ fontWeight: 700, color: 'var(--primary-navy)', fontSize: '0.88rem' }}>
              Investigator-Initiated Communication & Consent Record
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem', lineHeight: 1.5 }}>
              All responses are recorded by investigators on the patient's behalf following phone contact, in-person clinic visits, or external correspondence. Live two-way patient chat is not supported.
            </div>
          </div>
        </div>
      </div>

      {/* Standalone Page Header Controls */}
      {isStandalonePage && (
        <div className="card" style={{ padding: '1rem 1.25rem', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--primary-navy)' }}>
                Volunteer Communication & Consent Log
              </h2>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                Active Protocol: <strong>{trialId}</strong> | Managing Subject Dossier: <strong style={{ color: 'var(--accent-blue)' }}>{activePatientId}</strong>
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <input
                type="text"
                className="form-input"
                style={{ width: '180px', padding: '0.4rem 0.65rem', fontSize: '0.82rem' }}
                placeholder="Enter Patient ID..."
                value={patientInput}
                onChange={e => setPatientInput(e.target.value.toUpperCase())}
                onKeyDown={e => {
                  if (e.key === 'Enter' && patientInput.trim()) {
                    setActivePatientId(patientInput.trim())
                  }
                }}
              />
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  if (patientInput.trim()) setActivePatientId(patientInput.trim())
                }}
              >
                Switch Subject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <span style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--primary-navy)' }}>
            Communication History ({communications.length})
          </span>
          <span className="badge badge-purple" style={{ fontFamily: 'var(--font-mono)' }}>
            {activePatientId}
          </span>
          {patientName && (
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>• {patientName}</span>
          )}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => fetchCommunications(activePatientId)}
            disabled={loading}
          >
            🔄 Refresh
          </button>
          <button
            className="btn btn-primary btn-sm"
            style={{ fontWeight: 700 }}
            onClick={() => setShowSendForm(!showSendForm)}
          >
            {showSendForm ? 'Cancel New Message' : '✉ Send New Message'}
          </button>
        </div>
      </div>

      {sendSuccess && (
        <div className="card" style={{ background: 'var(--green-bg)', borderColor: 'var(--green-border)', color: 'var(--green-text)', padding: '0.65rem 1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span>✓</span>
          <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{sendSuccess}</span>
        </div>
      )}

      {/* Send Message Form Drawer */}
      {showSendForm && (
        <div className="card" style={{ border: '1.5px solid var(--accent-blue-border)', background: 'white', padding: '1.25rem', marginBottom: '1.25rem', borderRadius: '8px' }}>
          <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--primary-navy)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span>✉ Compose Investigator Communication</span>
          </h4>

          <form onSubmit={handleSendMessage}>
            <div className="form-grid" style={{ marginBottom: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Communication Type</label>
                <select
                  className="form-select"
                  value={messageType}
                  onChange={e => handleTypeChange(e.target.value as any)}
                >
                  <option value="CONSENT_REQUEST">Consent Request (Protocol Enrollment)</option>
                  <option value="FOLLOW_UP_REMINDER">Follow-Up Milestone Reminder</option>
                  <option value="TRIAL_UPDATE">Trial & Safety Protocol Update</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Recipient Subject ID</label>
                <input type="text" className="form-input" value={activePatientId} disabled />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                <label className="form-label" style={{ marginBottom: 0 }}>Message Content</label>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Template loaded — editable</span>
              </div>
              <textarea
                className="form-input"
                rows={3}
                value={messageText}
                onChange={e => setMessageText(e.target.value)}
                required
                style={{ fontSize: '0.85rem', lineHeight: 1.5 }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowSendForm(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={sending}>
                {sending ? 'Transmitting...' : '✓ Transmit & Record Entry'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Log Entries View */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
          <div className="spinner" />
          <div style={{ marginTop: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            Loading communication log for {activePatientId}...
          </div>
        </div>
      ) : error ? (
        <div className="card" style={{ background: 'var(--red-bg)', borderColor: 'var(--red-border)', color: 'var(--red-text)', padding: '1rem', textAlign: 'center' }}>
          <div style={{ fontWeight: 600, marginBottom: '0.5rem' }}>⚠ Error loading communication records</div>
          <div style={{ fontSize: '0.82rem', marginBottom: '0.75rem' }}>{error}</div>
          <button className="btn btn-secondary btn-sm" onClick={() => fetchCommunications(activePatientId)}>
            Retry Loading
          </button>
        </div>
      ) : communications.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem 2rem', background: '#FAFBFD' }}>
          <div style={{ fontSize: '2rem', marginBottom: '0.5rem', opacity: 0.5 }}>📭</div>
          <div style={{ fontWeight: 700, color: 'var(--primary-navy)', fontSize: '1rem' }}>
            No Communication Records Found
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', maxWidth: '440px', margin: '0.5rem auto 1.25rem' }}>
            No consent requests, reminders, or protocol updates have been recorded for subject <strong>{activePatientId}</strong> yet.
          </p>
          <button className="btn btn-primary btn-sm" onClick={() => setShowSendForm(true)}>
            + Send First Communication
          </button>
        </div>
      ) : (
        <div className="communication-timeline" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {communications.map(item => {
            const isConsent = item.message_type === 'CONSENT_REQUEST'
            const isReminder = item.message_type === 'FOLLOW_UP_REMINDER'
            const typeLabel = isConsent ? 'Consent Request' : isReminder ? 'Follow-Up Reminder' : 'Trial Update'
            const typeBadge = isConsent ? 'badge-purple' : isReminder ? 'badge-blue' : 'badge-amber'

            const isPending = item.response_status === 'PENDING'
            const isConsented = item.response_status === 'CONSENTED'
            const isDeclined = item.response_status === 'DECLINED'
            const respBadge = isConsented ? 'badge-green' : isDeclined ? 'badge-red' : isPending ? 'badge-amber' : 'badge-muted'
            const respLabel = isConsented ? '✓ Consented' : isDeclined ? '✗ Declined' : isPending ? '⏳ Pending Response' : '⊘ No Response'

            const sentTime = new Date(item.sent_at).toLocaleString([], {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })

            const respTime = item.responded_at
              ? new Date(item.responded_at).toLocaleString([], {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })
              : null

            return (
              <div
                key={item.id}
                className="card"
                style={{
                  borderLeft: `4px solid ${isConsented ? 'var(--green)' : isDeclined ? 'var(--red)' : isPending ? 'var(--amber)' : 'var(--accent-blue)'}`,
                  padding: '1.1rem 1.25rem',
                  marginBottom: 0
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.65rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <span className={`badge ${typeBadge}`} style={{ fontWeight: 700 }}>
                      {typeLabel}
                    </span>
                    <span className="badge badge-subtle" style={{ fontSize: '0.72rem' }}>
                      Status: {item.status}
                    </span>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      Sent on {sentTime}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <span className={`badge ${respBadge}`} style={{ fontWeight: 700 }}>
                      {respLabel}
                    </span>
                    {isPending && (
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{
                          background: '#EEF2FF',
                          color: '#4F46E5',
                          borderColor: '#C7D2FE',
                          fontWeight: 700,
                          fontSize: '0.75rem',
                          padding: '0.2rem 0.55rem'
                        }}
                        onClick={() => {
                          setActiveRespondEntry(item)
                          setResponseStatus('CONSENTED')
                          setResponseNote('Verbally confirmed by participant during telephone consultation.')
                        }}
                      >
                        ✍ Log Patient Response
                      </button>
                    )}
                  </div>
                </div>

                <div
                  style={{
                    fontSize: '0.88rem',
                    color: 'var(--text-primary)',
                    background: '#F8FAFC',
                    border: '1px solid #EDF2F7',
                    padding: '0.75rem 1rem',
                    borderRadius: '6px',
                    lineHeight: 1.5,
                    marginBottom: '0.5rem'
                  }}
                >
                  "{item.message_text}"
                </div>

                {/* Responded Details if present */}
                {!isPending && (
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.4rem', fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.5rem', background: '#F1F5F9', padding: '0.5rem 0.75rem', borderRadius: '5px' }}>
                    <span style={{ fontWeight: 700 }}>Recorded Response:</span>
                    <span>{item.response_note || 'No additional investigator notes provided.'}</span>
                    {respTime && (
                      <span style={{ marginLeft: 'auto', color: 'var(--text-muted)', fontSize: '0.72rem' }}>
                        Logged {respTime}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Log Patient Response Modal */}
      {activeRespondEntry && (
        <div className="modal-overlay" style={{ zIndex: 1100 }}>
          <div className="modal-content" style={{ maxWidth: '520px' }}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Log Patient Response</h3>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                  Recording outcome for Subject <strong>{activeRespondEntry.patient_id}</strong> on investigator's behalf
                </div>
              </div>
              <button className="modal-close" onClick={() => setActiveRespondEntry(null)}>×</button>
            </div>

            <form onSubmit={handleSaveResponse}>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Response Outcome</label>
                <select
                  className="form-select"
                  value={responseStatus}
                  onChange={e => setResponseStatus(e.target.value as any)}
                >
                  <option value="CONSENTED">Consented — Subject verbally or in-person agreed</option>
                  <option value="DECLINED">Declined — Subject declined participation / withdrew</option>
                  <option value="NO_RESPONSE">No Response — Subject uncontactable / no answer</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label">Investigator Contact Notes</label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={responseNote}
                  onChange={e => setResponseNote(e.target.value)}
                  placeholder="Specify method of contact (e.g. phone call, clinic consultation, signed consent document returned)..."
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setActiveRespondEntry(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={savingResponse}
                >
                  {savingResponse ? 'Saving...' : '✓ Save Response Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )

  // If used in a modal context with onClose prop and not standalone page
  if (onClose && !isStandalonePage) {
    return (
      <div className="modal-overlay" style={{ zIndex: 1050 }}>
        <div className="modal-content" style={{ maxWidth: '820px', maxHeight: '90vh', overflowY: 'auto' }}>
          <div className="modal-header">
            <div>
              <h2 className="modal-title">Volunteer Communication & Consent Log</h2>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                Subject: <strong>{activePatientId}</strong> | Study Protocol: <strong>{trialId}</strong>
              </div>
            </div>
            <button className="modal-close" onClick={onClose}>×</button>
          </div>
          {content}
        </div>
      </div>
    )
  }

  return content
}
