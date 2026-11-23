import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Modal from './Modal'
import { useAuth } from '../context/AuthContext'
import { submitReport } from '../firebase/trust'
import { REPORT_REASONS } from '../shared/constants'
import { validateReport } from '../shared/validation'

// targetType: 'gig' | 'service' | 'user'
export default function ReportButton({ targetType, targetId, targetOwnerUid, targetTitle, className = 'mk-link-btn' }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ reason: '', details: '' })
  const [state, setState] = useState({ busy: false, error: '', done: false })

  if (user?.uid === targetOwnerUid) return null

  function start() {
    if (!user) {
      navigate(`/signin?returnTo=${encodeURIComponent(window.location.pathname)}`)
      return
    }
    if (!user.emailVerified) {
      navigate(`/verify-email?returnTo=${encodeURIComponent(window.location.pathname)}`)
      return
    }
    setOpen(true)
  }

  async function submit(event) {
    event.preventDefault()
    const problem = validateReport(form)
    if (problem) return setState({ busy: false, error: problem, done: false })

    setState({ busy: true, error: '', done: false })
    try {
      await submitReport(user, { targetType, targetId, targetOwnerUid, targetTitle, ...form })
      setState({ busy: false, error: '', done: true })
    } catch (error) {
      console.error('Report error:', error)
      const already = error?.code === 'permission-denied'
      setState({
        busy: false,
        error: already ? 'You have already reported this, or reporting is unavailable right now.' : 'Could not send your report. Try again.',
        done: false,
      })
    }
  }

  return (
    <>
      <button type="button" className={className} onClick={start}>⚑ Report</button>

      {open && (
        <Modal title="Report this" onClose={() => setOpen(false)}>
          {state.done ? (
            <>
              <p className="mk-success">Thank you. Our team will review your report.</p>
              <button className="mk-btn" onClick={() => setOpen(false)}>Close</button>
            </>
          ) : (
            <form className="mk-form" onSubmit={submit}>
              <label className="mk-field">
                <span>What is the problem? *</span>
                <select value={form.reason} onChange={event => setForm({ ...form, reason: event.target.value })}>
                  <option value="">Choose a reason…</option>
                  {Object.entries(REPORT_REASONS).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
                </select>
              </label>

              <label className="mk-field">
                <span>Details (optional)</span>
                <textarea rows={4} maxLength={600} value={form.details} onChange={event => setForm({ ...form, details: event.target.value })} />
              </label>

              {state.error && <p className="mk-error" role="alert">{state.error}</p>}
              <button className="mk-btn mk-btn-primary" disabled={state.busy}>{state.busy ? 'Sending…' : 'Send report'}</button>
            </form>
          )}
        </Modal>
      )}
    </>
  )
}