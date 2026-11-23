import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { hasReviewed, submitReview } from '../firebase/trust'
import { validateReview } from '../shared/validation'

export function Stars({ value = 0, size = 16 }) {
  const rounded = Math.round(value)
  return (
    <span className="mk-stars" aria-label={`${value.toFixed(1)} out of 5`} style={{ fontSize: size }}>
      {[1, 2, 3, 4, 5].map(n => <span key={n} className={n <= rounded ? 'on' : ''}>★</span>)}
    </span>
  )
}

// role: 'client' (gig owner reviewing the worker) | 'freelancer' (worker reviewing the client)
export default function ReviewBox({ application, role }) {
  const { user } = useAuth()
  const [reviewed, setReviewed] = useState(null)
  const [form, setForm] = useState({ rating: 0, comment: '' })
  const [state, setState] = useState({ busy: false, error: '' })

  useEffect(() => {
    let mounted = true
    hasReviewed(application.id, user.uid)
      .then(value => mounted && setReviewed(value))
      .catch(() => mounted && setReviewed(false))
    return () => { mounted = false }
  }, [application.id, user.uid])

  if (reviewed === null) return null
  if (reviewed) return <p className="mk-success">Thanks — your review is posted.</p>

  async function submit(event) {
    event.preventDefault()
    const problem = validateReview(form)
    if (problem) return setState({ busy: false, error: problem })

    setState({ busy: true, error: '' })
    try {
      await submitReview({ application, reviewer: user, role, ...form })
      setReviewed(true)
    } catch (error) {
      console.error('Review error:', error)
      setState({ busy: false, error: 'Could not post your review. Try again.' })
    }
  }

  return (
    <form className="mk-review-form" onSubmit={submit}>
      <b>{role === 'client' ? 'How was working with them?' : 'How was this client?'}</b>

      <div className="mk-star-pick" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map(n => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={form.rating === n}
            className={n <= form.rating ? 'on' : ''}
            onClick={() => setForm({ ...form, rating: n })}
            aria-label={`${n} star${n > 1 ? 's' : ''}`}
          >
            ★
          </button>
        ))}
      </div>

      <textarea
        rows={3}
        maxLength={600}
        value={form.comment}
        onChange={event => setForm({ ...form, comment: event.target.value })}
        placeholder="Share a few words (optional)"
      />

      {state.error && <p className="mk-error" role="alert">{state.error}</p>}
      <button className="mk-btn mk-btn-primary mk-btn-sm" disabled={state.busy}>{state.busy ? 'Posting…' : 'Post review'}</button>
    </form>
  )
}