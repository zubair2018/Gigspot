import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  applyToGig,
  getMyApplication,
  getProfile,
  withdrawApplication,
} from '../firebase/db'
import { APPLICATION_LABELS } from '../shared/constants'
import { validateApplication } from '../shared/validation'
import ReviewBox from './ReviewBox'

const STATUS_NOTE = {
  pending: 'The client has your proposal and will review it.',
  shortlisted: 'Good news — the client shortlisted you. Keep the conversation going in chat.',
  accepted: 'You were accepted for this gig! Confirm the details in chat.',
  rejected: 'The client chose someone else this time. Keep applying — there are more gigs.',
  withdrawn: 'You withdrew this application.',
  completed: 'This gig is complete. Thanks for the work — leave a review below.',
}

export default function ApplyPanel({ gig, user }) {
  const navigate = useNavigate()
  const returnTo = encodeURIComponent(`/job/${gig.id}`)

  const [application, setApplication] = useState(null)
  const [loading, setLoading] = useState(Boolean(user))
  const [open, setOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    proposal: '',
    expectedPrice: gig.budgetType === 'unpaid' || gig.budgetType === 'negotiable' ? '' : gig.payMin ?? '',
    availabilityNote: '',
  })

  useEffect(() => {
    let mounted = true

    async function load() {
      if (!user) {
        setLoading(false)
        return
      }

      try {
        const existing = await getMyApplication(gig.id, user.uid)
        if (mounted) setApplication(existing)
      } catch {
        // No application yet (or lookup blocked) – show the form.
      } finally {
        if (mounted) setLoading(false)
      }
    }

    load()
    return () => { mounted = false }
  }, [gig.id, user])

  function set(field, value) {
    setForm(previous => ({ ...previous, [field]: value }))
  }

  async function submit(event) {
    event.preventDefault()
    setError('')

    const validationError = validateApplication(form)
    if (validationError) {
      setError(validationError)
      return
    }

    setSubmitting(true)

    try {
      let profile = null
      try { profile = await getProfile(user.uid) } catch { /* optional */ }

      await applyToGig(gig, user, form, profile)
      setApplication(await getMyApplication(gig.id, user.uid))
      setOpen(false)
    } catch (err) {
      console.error('Apply error:', err)
      setError(
        err.code === 'permission-denied'
          ? 'You cannot apply to this gig right now. Make sure your email is verified and the gig is still open.'
          : 'Could not send your application. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  async function withdraw() {
    if (!window.confirm('Withdraw your application?')) return
    try {
      await withdrawApplication(application.id)
      setApplication(await getMyApplication(gig.id, user.uid))
    } catch (err) {
      console.error('Withdraw error:', err)
      setError('Could not withdraw. Please try again.')
    }
  }

  if (!user) {
    return (
      <div className="mk-apply">
        <button className="mk-apply-cta" onClick={() => navigate(`/signin?returnTo=${returnTo}`)}>
          Sign in to apply — it’s free
        </button>
      </div>
    )
  }

  if (!user.emailVerified) {
    return (
      <div className="mk-apply">
        <button className="mk-apply-cta" onClick={() => navigate(`/verify-email?returnTo=${returnTo}`)}>
          Verify your email to apply
        </button>
      </div>
    )
  }

  if (loading) return <div className="mk-apply"><p className="mk-muted">Checking your application…</p></div>

  if (application) {
    return (
      <div className="mk-apply mk-apply-done">
        <div className="mk-apply-head">
          <span className={`mk-status mk-status-${application.status}`}>
            {APPLICATION_LABELS[application.status] || application.status}
          </span>
          <span className="mk-muted">Your price: ₹{Number(application.expectedPrice).toLocaleString('en-IN')}</span>
        </div>

        <p className="mk-apply-note">{STATUS_NOTE[application.status]}</p>

        {application.status === 'completed' && <ReviewBox application={application} role="freelancer" />}

        <div className="mk-row">
          {application.chatId && application.status !== 'withdrawn' && (
            <Link className="mk-btn mk-btn-primary" to={`/chat/${application.chatId}`}>Open chat</Link>
          )}
          {['pending', 'shortlisted'].includes(application.status) && (
            <button className="mk-btn" onClick={withdraw}>Withdraw</button>
          )}
        </div>

        {error && <p className="mk-error" role="alert">{error}</p>}
      </div>
    )
  }

  if (!open) {
    return (
      <div className="mk-apply">
        <button className="mk-apply-cta" onClick={() => setOpen(true)}>Apply for this gig — free</button>
      </div>
    )
  }

  return (
    <form className="mk-apply" onSubmit={submit}>
      <h3 className="mk-apply-title">Your application</h3>

      <label className="mk-field">
        <span>Why are you a good fit? *</span>
        <textarea
          value={form.proposal}
          onChange={event => set('proposal', event.target.value)}
          minLength={20}
          maxLength={1000}
          rows={5}
          placeholder="Briefly describe your experience and how you would do this work."
          required
        />
        <small>{form.proposal.length}/1000</small>
      </label>

      <div className="mk-grid-2">
        <label className="mk-field">
          <span>Your price (₹) *</span>
          <input
            type="number"
            min="0"
            max="1000000000"
            value={form.expectedPrice}
            onChange={event => set('expectedPrice', event.target.value)}
            required
          />
        </label>

        <label className="mk-field">
          <span>Availability</span>
          <input
            value={form.availabilityNote}
            onChange={event => set('availabilityNote', event.target.value)}
            maxLength={200}
            placeholder="e.g. Available tomorrow"
          />
        </label>
      </div>

      {error && <p className="mk-error" role="alert">{error}</p>}

      <div className="mk-row">
        <button type="submit" className="mk-btn mk-btn-primary" disabled={submitting}>
          {submitting ? 'Sending…' : 'Send application'}
        </button>
        <button type="button" className="mk-btn" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </form>
  )
}