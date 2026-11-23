import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Modal from './Modal'
import { useAuth } from '../context/AuthContext'
import { getMyJobs } from '../firebase/db'
import { sendInvitation } from '../firebase/trust'
import { validateInvite } from '../shared/validation'

// QuickHire: invite someone directly. A gig is optional, so businesses can search for
// talent without posting first.
export default function InviteButton({ profile, className = 'mk-btn mk-btn-primary' }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [gigs, setGigs] = useState([])
  const [form, setForm] = useState({ gigId: '', message: '' })
  const [state, setState] = useState({ busy: false, error: '', done: false })

  useEffect(() => {
    if (!open || !user) return
    getMyJobs(user.uid, null, 30)
      .then(page => setGigs(page.items.filter(item => item.status === 'published')))
      .catch(() => setGigs([]))
  }, [open, user])

  if (user?.uid === profile.uid) return null

  function start() {
    if (!user) return navigate(`/signin?returnTo=${encodeURIComponent(window.location.pathname)}`)
    if (!user.emailVerified) return navigate(`/verify-email?returnTo=${encodeURIComponent(window.location.pathname)}`)
    setOpen(true)
  }

  async function submit(event) {
    event.preventDefault()
    const problem = validateInvite(form)
    if (problem) return setState({ busy: false, error: problem, done: false })

    setState({ busy: true, error: '', done: false })
    try {
      const gig = gigs.find(item => item.id === form.gigId) || null
      await sendInvitation({ from: user, toProfile: profile, gig, message: form.message })
      setState({ busy: false, error: '', done: true })
    } catch (error) {
      console.error('Invite error:', error)
      setState({
        busy: false,
        done: false,
        error: error?.code === 'permission-denied'
          ? 'You may have already invited this person for this gig, or invitations are unavailable.'
          : 'Could not send the invitation. Try again.',
      })
    }
  }

  return (
    <>
      <button type="button" className={className} onClick={start}>⚡ Invite to apply</button>

      {open && (
        <Modal title={`Invite ${profile.name}`} onClose={() => setOpen(false)}>
          {state.done ? (
            <>
              <p className="mk-success">Invitation sent. You will be notified when they reply, and you can chat once they accept.</p>
              <button className="mk-btn" onClick={() => setOpen(false)}>Close</button>
            </>
          ) : (
            <form className="mk-form" onSubmit={submit}>
              <label className="mk-field">
                <span>For which gig? (optional)</span>
                <select value={form.gigId} onChange={event => setForm({ ...form, gigId: event.target.value })}>
                  <option value="">General invitation — no gig yet</option>
                  {gigs.map(gig => <option key={gig.id} value={gig.id}>{gig.title}</option>)}
                </select>
              </label>

              <label className="mk-field">
                <span>Message *</span>
                <textarea
                  rows={4}
                  maxLength={600}
                  value={form.message}
                  onChange={event => setForm({ ...form, message: event.target.value })}
                  placeholder="Tell them what you need and when."
                />
                <small>{form.message.length}/600</small>
              </label>

              {state.error && <p className="mk-error" role="alert">{state.error}</p>}
              <button className="mk-btn mk-btn-primary" disabled={state.busy}>{state.busy ? 'Sending…' : 'Send invitation'}</button>
            </form>
          )}
        </Modal>
      )}
    </>
  )
}