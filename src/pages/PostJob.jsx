import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { createJob } from '../firebase/db'
import {
  BUDGET_TYPES,
  CATEGORIES,
  DISTRICT_OPTIONS,
  GIG_TYPES,
  OTHER_TOWN,
  PAY_TYPES,
  REMOTE_LOCATION,
  WORK_MODES,
  subcategoriesFor,
  townsFor,
} from '../shared/constants'
import { emptyListingForm, listingPayload } from '../shared/listingForm.js'
import { validateListing } from '../shared/validation.js'

export default function PostJob() {
  const { user, signInWithGoogle, signingIn } = useAuth()
  const navigate = useNavigate()

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState(emptyListingForm('job'))

  function set(field, value) {
    setForm(previous => {
      const next = { ...previous, [field]: value }
      if (field === 'category') next.subcategory = ''
      if (field === 'district') next.town = ''
      if (field === 'gigType' && value === 'remote') next.availability = 'remote'
      return next
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const validationError = validateListing(form, 'job')
    if (validationError) {
      setError(validationError)
      return
    }

    if (!user) {
      await signInWithGoogle()
      return
    }

    setSubmitting(true)

    try {
      const jobId = await createJob(listingPayload(form, 'job'), user)
      navigate(`/job/${jobId}`)
    } catch (error) {
      console.error('Gig create error:', error)
      setError('Could not post your gig. Check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (!user) {
    return (
      <AuthRequiredCard
        title="Sign in to post a gig"
        description="Posting is free. Applicants contact you directly."
        signingIn={signingIn}
        onSignIn={signInWithGoogle}
      />
    )
  }

  return (
    <div className="min-h-screen py-10 px-4" style={{ background: 'var(--cream)' }}>
      <div className="max-w-xl mx-auto">
        <button onClick={() => navigate(-1)} className="text-sm mb-5" style={{ color: 'var(--muted)' }}>
          ← Back
        </button>

        <div className="rounded-2xl p-5 mb-5" style={{ background: 'var(--forest)' }}>
          <p className="text-3xl">🧑‍💼</p>
          <h1
            className="font-black text-2xl mt-2"
            style={{ fontFamily: '"Playfair Display", serif', color: 'var(--cream)' }}
          >
            Post a Gig
          </h1>
          <p className="text-sm mt-1" style={{ color: 'rgba(246,233,208,0.64)' }}>
            Free and published instantly. People across Jammu &amp; Kashmir can apply. Reported content may be reviewed or removed.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl p-6 space-y-4"
          style={{ background: '#fff', border: '1px solid rgba(4,50,34,0.08)' }}
        >
          <ListingForm form={form} set={set} type="job" />

          {error && <ErrorBox message={error} />}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl font-bold disabled:opacity-60"
            style={{
              background: 'var(--forest)',
              color: 'var(--cream)',
              fontFamily: '"Playfair Display", serif',
            }}
          >
            {submitting ? 'Posting...' : 'Post gig for free →'}
          </button>
        </form>
      </div>
    </div>
  )
}

export function ListingForm({ form, set, type }) {
  const isSkill = type === 'skill'
  const isRemoteDistrict = form.district === REMOTE_LOCATION
  const today = new Date().toISOString().slice(0, 10)

  return (
    <>
      <div>
        <label className="label" htmlFor="listing-title">
          {isSkill ? 'Your service title *' : 'What do you need? *'}
        </label>
        <input
          id="listing-title"
          className="input"
          value={form.title}
          onChange={event => set('title', event.target.value)}
          placeholder={isSkill ? 'Wedding photography, Logo design, Home tutoring...' : 'Photographer needed for a wedding tomorrow'}
          minLength={5}
          maxLength={100}
          required
        />
      </div>

      {!isSkill && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="gig-type">Type of gig *</label>
            <select
              id="gig-type"
              className="input cursor-pointer"
              value={form.gigType}
              onChange={event => set('gigType', event.target.value)}
            >
              {Object.entries(GIG_TYPES).map(([key, text]) => (
                <option key={key} value={key}>{text}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="gig-deadline">Date / deadline</label>
            <input
              id="gig-deadline"
              className="input"
              type="date"
              min={today}
              value={form.deadline}
              onChange={event => set('deadline', event.target.value)}
            />
          </div>

          <div className="col-span-2">
            <label className="label" htmlFor="gig-duration">How long will it take?</label>
            <input
              id="gig-duration"
              className="input"
              value={form.duration || ''}
              onChange={event => set('duration', event.target.value)}
              placeholder="2 days, 3 hours, 1 month..."
              maxLength={40}
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="listing-category">Category *</label>
          <select
            id="listing-category"
            className="input cursor-pointer"
            value={form.category}
            onChange={event => set('category', event.target.value)}
          >
            {CATEGORIES.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="label" htmlFor="listing-subcategory">Kind of work *</label>
          <select
            id="listing-subcategory"
            className="input cursor-pointer"
            value={form.subcategory}
            onChange={event => set('subcategory', event.target.value)}
            required
          >
            <option value="">Choose...</option>
            {subcategoriesFor(form.category).map(item => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="listing-district">District *</label>
          <select
            id="listing-district"
            className="input cursor-pointer"
            value={form.district}
            onChange={event => set('district', event.target.value)}
            required
          >
            <option value="">Choose...</option>
            {DISTRICT_OPTIONS.map(item => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="label" htmlFor="listing-town">Town / locality *</label>
          <select
            id="listing-town"
            className="input cursor-pointer"
            value={form.town}
            onChange={event => set('town', event.target.value)}
            disabled={!form.district || isRemoteDistrict}
            required={!isRemoteDistrict}
          >
            <option value="">{isRemoteDistrict ? 'Not needed' : 'Choose...'}</option>
            {!isRemoteDistrict && townsFor(form.district).map(item => (
              <option key={item} value={item}>{item === OTHER_TOWN ? 'Other / not listed' : item}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="label" htmlFor="listing-work-mode">Work mode *</label>
        <select
          id="listing-work-mode"
          className="input cursor-pointer"
          value={form.availability}
          onChange={event => set('availability', event.target.value)}
        >
          {Object.entries(WORK_MODES).map(([key, text]) => (
            <option key={key} value={key}>{text}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="label" htmlFor="listing-description">
          {isSkill ? 'Describe your experience and service *' : 'Describe the work *'}
        </label>
        <textarea
          id="listing-description"
          className="input min-h-[110px] resize-y"
          value={form.description}
          onChange={event => set('description', event.target.value)}
          placeholder={
            isSkill
              ? 'Experience, past work, delivery time...'
              : 'What needs doing, when, where, and any requirements...'
          }
          minLength={20}
          maxLength={3000}
          required
        />
      </div>

      {!isSkill && (
        <div>
          <label className="label" htmlFor="gig-budget-type">How is this gig paid? *</label>
          <select
            id="gig-budget-type"
            className="input cursor-pointer"
            value={form.budgetType}
            onChange={event => set('budgetType', event.target.value)}
          >
            {Object.entries(BUDGET_TYPES).map(([key, text]) => (
              <option key={key} value={key}>{text}</option>
            ))}
          </select>

          {form.budgetType === 'unpaid' && (
            <p className="mt-1 text-xs" style={{ color: '#7a4b00' }}>
              Unpaid gigs are labelled clearly so people know before they apply. Be honest about what you offer
              (experience, certificate, meals...). Do not ask applicants to pay you.
            </p>
          )}
          {form.budgetType === 'negotiable' && (
            <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
              Applicants will propose their own price.
            </p>
          )}
        </div>
      )}

      {(isSkill || ['fixed', 'hourly'].includes(form.budgetType)) && (
        <div>
          <label className="label">
            {isSkill ? 'Your rate (₹) *' : form.budgetType === 'hourly' ? 'Hourly rate (₹) *' : 'Budget (₹) *'}
          </label>
          <div className="grid grid-cols-3 gap-2">
            <input
              id="listing-pay-min"
              className="input"
              type="number"
              min="0"
              max="1000000000"
              required
              value={form.payMin}
              onChange={event => set('payMin', event.target.value)}
              placeholder="Min"
              aria-label="Minimum"
            />
            <input
              id="listing-pay-max"
              className="input"
              type="number"
              min="0"
              max="1000000000"
              required
              value={form.payMax}
              onChange={event => set('payMax', event.target.value)}
              placeholder="Max"
              aria-label="Maximum"
            />
            {form.budgetType === 'hourly' ? (
              <span className="input" aria-label="Rate unit">/hour</span>
            ) : (
              <select
                id="listing-pay-unit"
                className="input cursor-pointer"
                value={form.payType}
                onChange={event => set('payType', event.target.value)}
                aria-label="Rate unit"
              >
                {PAY_TYPES.map(payType => (
                  <option key={payType} value={payType}>{payType}</option>
                ))}
              </select>
            )}
          </div>
        </div>
      )}

      <div>
        <label className="label" htmlFor="listing-tags">
          {isSkill ? 'Skills and tools' : 'Skills needed'}
        </label>
        <input
          id="listing-tags"
          className="input"
          value={form.tags}
          onChange={event => set('tags', event.target.value)}
          placeholder="Photography, Editing, Lightroom"
          maxLength={220}
        />
        <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>Separate with commas (up to 5).</p>
      </div>

      {!isSkill && (
        <label className="flex items-start gap-3 rounded-xl p-3 cursor-pointer" style={{ background: '#fff8e6', border: '1px solid #f3dfa2' }}>
          <input
            type="checkbox"
            className="mt-1"
            checked={Boolean(form.urgent)}
            onChange={event => set('urgent', event.target.checked)}
          />
          <span className="text-sm">
            <b>⚡ Urgent</b> — I need someone within the next 48 hours.
            <span className="block text-xs" style={{ color: 'var(--muted)' }}>Urgent gigs get an Urgent badge and can be filtered on Explore.</span>
          </span>
        </label>
      )}

      {isSkill && (
        <div>
          <label className="label" htmlFor="service-portfolio">Portfolio links (optional, up to 5)</label>
          <textarea
            id="service-portfolio"
            className="input min-h-[100px] resize-y"
            value={form.portfolioText}
            onChange={event => set('portfolioText', event.target.value)}
            placeholder={'Website | https://example.com\nhttps://youtube.com/...'}
            maxLength={10500}
            aria-describedby="portfolio-help"
          />
          <p id="portfolio-help" className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
            One HTTPS link per line. Optionally add a label followed by |. Links do not prove ownership or professional verification.
          </p>
        </div>
      )}
    </>
  )
}

export function ErrorBox({ message }) {
  return (
    <div
      className="rounded-xl px-4 py-3 text-sm"
      style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626' }}
      role="alert"
    >
      ⚠️ {message}
    </div>
  )
}

export function AuthRequiredCard({ title, description, signingIn, onSignIn }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'var(--cream)' }}>
      <div
        className="rounded-2xl p-8 max-w-sm w-full text-center"
        style={{ background: '#fff', border: '1px solid rgba(4,50,34,0.1)' }}
      >
        <p className="text-4xl">🔒</p>
        <h1
          className="font-black text-2xl mt-3"
          style={{ fontFamily: '"Playfair Display", serif', color: 'var(--forest)' }}
        >
          {title}
        </h1>
        <p className="text-sm mt-2 mb-5" style={{ color: 'var(--muted)' }}>{description}</p>
        <button
          onClick={onSignIn}
          disabled={signingIn}
          className="btn-primary w-full py-3 disabled:opacity-60"
        >
          {signingIn ? 'Opening sign-in...' : 'Sign in with Google →'}
        </button>
      </div>
    </div>
  )
}