import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getProfile, saveProfile } from '../firebase/db'
import {
  ACCOUNT_FOCUS,
  AVAILABILITY_STATUS,
  DISTRICT_OPTIONS,
  OTHER_TOWN,
  PROFILE_TYPES,
  REMOTE_LOCATION,
  VERIFICATION_STATUS,
  WORK_MODES,
  townsFor,
} from '../shared/constants'
import { parsePortfolio, parseSkillList, validateProfile } from '../shared/validation'

const EMPTY = {
  name: '',
  headline: '',
  bio: '',
  profileType: 'individual',
  businessName: '',
  district: '',
  town: '',
  skillsText: '',
  workMode: 'onsite',
  availabilityStatus: 'available',
  accountFocus: 'both',
  portfolioText: '',
  listed: true,
  verificationStatus: 'none',
  verificationNote: '',
  requestVerification: false,
}

export default function ProfileEdit() {
  const { user } = useAuth()
  const [form, setForm] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true

    async function load() {
      let profile = null
      try { profile = await getProfile(user.uid) } catch { /* new profile */ }

      if (!mounted) return

      setForm(profile
        ? {
            name: profile.name || '',
            headline: profile.headline || '',
            bio: profile.bio || '',
            profileType: profile.profileType || 'individual',
            businessName: profile.businessName || '',
            district: profile.district || '',
            town: profile.town || '',
            skillsText: (profile.skills || []).join(', '),
            workMode: profile.workMode || 'onsite',
            availabilityStatus: profile.availabilityStatus || 'available',
            accountFocus: profile.accountFocus || 'both',
            portfolioText: (profile.portfolio || [])
              .map(link => `${link.label || ''}${link.label ? ' | ' : ''}${link.url || ''}`)
              .join('\n'),
            listed: profile.listed !== false,
            verificationStatus: profile.verificationStatus || 'none',
            verificationNote: profile.verificationNote || '',
            requestVerification: false,
          }
        : { ...EMPTY, name: user.displayName || '' })
      setLoading(false)
    }

    load()
    return () => { mounted = false }
  }, [user])

  function set(field, value) {
    setMessage('')
    setForm(previous => {
      const next = { ...previous, [field]: value }
      if (field === 'district') next.town = ''
      return next
    })
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setMessage('')

    const validationError = validateProfile(form)
    if (validationError) {
      setError(validationError)
      return
    }

    setSaving(true)

    try {
      await saveProfile(user, {
        ...form,
        skills: parseSkillList(form.skillsText),
        portfolio: parsePortfolio(form.portfolioText),
      })
      setForm(previous => ({
        ...previous,
        verificationStatus: previous.requestVerification && ['none', 'rejected'].includes(previous.verificationStatus)
          ? 'pending'
          : previous.verificationStatus,
        requestVerification: false,
      }))
      setMessage('Profile saved.')
    } catch (err) {
      console.error('Profile save error:', err)
      setError(
        err.code === 'permission-denied'
          ? 'Could not save. Make sure your email is verified.'
          : 'Could not save your profile. Please try again.',
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading || !form) {
    return <div className="mk-page"><p className="mk-muted mk-center">Loading profile…</p></div>
  }

  const remote = form.district === REMOTE_LOCATION

  return (
    <div className="mk-page">
      <div className="mk-container mk-narrow">
        <div className="mk-tabs" role="navigation" aria-label="Account">
          <Link className="active" to="/profile">Profile</Link>
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/my-jobs">My gigs</Link>
          <Link to="/my-skills">My services</Link>
          <Link to="/saved">Saved</Link>
        </div>

        <h1 className="mk-title">Your profile</h1>
        <p className="mk-subtitle">
          One account for working and hiring. A complete profile gets more replies.
          {' '}
          {form.listed && <Link to={`/u/${user.uid}`}>View public profile →</Link>}
        </p>

        <form className="mk-card mk-form" onSubmit={submit}>
          <div className="mk-grid-2">
            <label className="mk-field">
              <span>Full name *</span>
              <input value={form.name} onChange={e => set('name', e.target.value)} maxLength={60} required />
            </label>

            <label className="mk-field">
              <span>I am a</span>
              <select value={form.profileType} onChange={e => set('profileType', e.target.value)}>
                {Object.entries(PROFILE_TYPES).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
              </select>
            </label>
          </div>

          {form.profileType === 'business' && (
            <label className="mk-field">
              <span>Business name *</span>
              <input value={form.businessName} onChange={e => set('businessName', e.target.value)} maxLength={80} required />
            </label>
          )}

          <label className="mk-field">
            <span>Headline</span>
            <input
              value={form.headline}
              onChange={e => set('headline', e.target.value)}
              maxLength={80}
              placeholder="Wedding photographer · Srinagar"
            />
          </label>

          <label className="mk-field">
            <span>About you</span>
            <textarea
              rows={4}
              value={form.bio}
              onChange={e => set('bio', e.target.value)}
              maxLength={600}
              placeholder="Your experience, what you offer, what you are looking for."
            />
            <small>{form.bio.length}/600</small>
          </label>

          <div className="mk-grid-2">
            <label className="mk-field">
              <span>District *</span>
              <select value={form.district} onChange={e => set('district', e.target.value)} required>
                <option value="">Choose…</option>
                {DISTRICT_OPTIONS.map(item => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>

            <label className="mk-field">
              <span>Town / locality {remote ? '' : '*'}</span>
              <select value={form.town} onChange={e => set('town', e.target.value)} disabled={!form.district || remote} required={!remote}>
                <option value="">{remote ? 'Not needed' : 'Choose…'}</option>
                {!remote && townsFor(form.district).map(item => (
                  <option key={item} value={item}>{item === OTHER_TOWN ? 'Other / not listed' : item}</option>
                ))}
              </select>
            </label>
          </div>

          <label className="mk-field">
            <span>Skills</span>
            <input
              value={form.skillsText}
              onChange={e => set('skillsText', e.target.value)}
              placeholder="Photography, Video editing, Lightroom"
            />
            <small>Separate with commas (up to 10).</small>
          </label>

          <div className="mk-grid-3">
            <label className="mk-field">
              <span>Work preference</span>
              <select value={form.workMode} onChange={e => set('workMode', e.target.value)}>
                {Object.entries(WORK_MODES).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
              </select>
            </label>

            <label className="mk-field">
              <span>Availability</span>
              <select value={form.availabilityStatus} onChange={e => set('availabilityStatus', e.target.value)}>
                {Object.entries(AVAILABILITY_STATUS).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
              </select>
            </label>

            <label className="mk-field">
              <span>I want to</span>
              <select value={form.accountFocus} onChange={e => set('accountFocus', e.target.value)}>
                {Object.entries(ACCOUNT_FOCUS).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
              </select>
            </label>
          </div>

          <label className="mk-field">
            <span>Portfolio links (optional, up to 5)</span>
            <textarea
              rows={3}
              value={form.portfolioText}
              onChange={e => set('portfolioText', e.target.value)}
              placeholder={'Instagram | https://instagram.com/yourname\nhttps://yourwebsite.com'}
            />
            <small>One HTTPS link per line. Optional label before “|”.</small>
          </label>

          <label className="mk-check">
            <input type="checkbox" checked={form.listed} onChange={e => set('listed', e.target.checked)} />
            <span>
              <b>List me in the talent directory</b>
              <small>Businesses can find your public profile and invite you to apply. Your email is never shown.</small>
            </span>
          </label>

          <div className="mk-verify">
            <div className="mk-verify-head">
              <b>Verification</b>
              <span className={`mk-vstatus mk-vstatus-${form.verificationStatus}`}>
                {form.verificationStatus === 'verified' ? '✔ ' : ''}{VERIFICATION_STATUS[form.verificationStatus]}
              </span>
            </div>

            {form.verificationStatus === 'verified' && (
              <small>Your profile shows a Verified badge. Free during the early phase.</small>
            )}
            {form.verificationStatus === 'pending' && (
              <small>An administrator is reviewing your details. You will see the badge once approved.</small>
            )}

            {['none', 'rejected'].includes(form.verificationStatus) && (
              <>
                <small>
                  {form.profileType === 'business'
                    ? 'Business verification: share a licence or registration number (Udyam, GST, shop licence), your website or a social page we can check.'
                    : 'Profile verification: share a portfolio, Instagram or LinkedIn link we can check.'}
                  {' '}Never type ID numbers such as Aadhaar or bank details.
                </small>

                <label className="mk-field">
                  <span>Details for the reviewer</span>
                  <textarea
                    rows={2}
                    maxLength={300}
                    value={form.verificationNote}
                    onChange={e => set('verificationNote', e.target.value)}
                    placeholder={form.profileType === 'business' ? 'Udyam registration no. / website / Instagram page' : 'https://instagram.com/yourname'}
                  />
                </label>

                <label className="mk-check">
                  <input type="checkbox" checked={form.requestVerification} onChange={e => set('requestVerification', e.target.checked)} />
                  <span><b>Request verification when I save</b></span>
                </label>
              </>
            )}
          </div>

          {error && <p className="mk-error" role="alert">{error}</p>}
          {message && <p className="mk-success" role="status">{message}</p>}

          <button className="mk-btn mk-btn-primary mk-btn-lg" disabled={saving}>
            {saving ? 'Saving…' : 'Save profile'}
          </button>
        </form>
      </div>
    </div>
  )
}