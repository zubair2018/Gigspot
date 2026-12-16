import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getProfile, getSiteSettings, saveProfile } from '../firebase/db'
import {
  ACCOUNT_FOCUS,
  AVAILABILITY_STATUS,
  DISTRICT_OPTIONS,
  OTHER_TOWN,
  PROFILE_TYPES,
  REMOTE_LOCATION,
  VERIFICATION_STATUS,
  WORK_MODES,
  formatLocation,
  townsFor,
} from '../shared/constants'
import { profileCompleteness, strengthLabel } from '../shared/profile'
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

function formFromProfile(profile, user) {
  if (!profile) return { ...EMPTY, name: user.displayName || '' }

  return {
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
}

export default function ProfileEdit() {
  const { user } = useAuth()
  const [form, setForm] = useState(null)
  const [snapshot, setSnapshot] = useState(null) // the last SAVED version (shown in view mode, restored on Cancel)
  const [editing, setEditing] = useState(false)
  const [hasProfile, setHasProfile] = useState(false)
  const [verificationOpen, setVerificationOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true

    async function load() {
      let profile = null
      try { profile = await getProfile(user.uid) } catch { /* new profile */ }
      const settings = await getSiteSettings()

      if (!mounted) return

      const loaded = formFromProfile(profile, user)
      setForm(loaded)
      setSnapshot(loaded)
      setHasProfile(Boolean(profile))
      setEditing(!profile) // first time: go straight to the form
      setVerificationOpen(Boolean(settings.verificationOpen))
      setLoading(false)
    }

    load()
    return () => { mounted = false }
  }, [user])

  // The green "saved" message fades away by itself.
  useEffect(() => {
    if (!message) return undefined
    const timer = window.setTimeout(() => setMessage(''), 6000)
    return () => window.clearTimeout(timer)
  }, [message])

  function set(field, value) {
    setForm(previous => {
      const next = { ...previous, [field]: value }
      if (field === 'district') next.town = ''
      return next
    })
  }

  function startEditing() {
    setError('')
    setMessage('')
    setForm(snapshot)
    setEditing(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function cancelEditing() {
    setError('')
    setForm(snapshot)
    setEditing(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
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
      const asking = verificationOpen && form.requestVerification

      await saveProfile(user, {
        ...form,
        requestVerification: asking,
        skills: parseSkillList(form.skillsText),
        portfolio: parsePortfolio(form.portfolioText),
      })

      const savedForm = {
        ...form,
        verificationStatus: asking && ['none', 'rejected'].includes(form.verificationStatus)
          ? 'pending'
          : form.verificationStatus,
        requestVerification: false,
      }

      setForm(savedForm)
      setSnapshot(savedForm)
      setHasProfile(true)
      setEditing(false) // back to the profile view
      setMessage('Your profile was saved.')
      window.scrollTo({ top: 0, behavior: 'smooth' })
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

  const tabs = (
    <div className="mk-tabs" role="navigation" aria-label="Account">
      <Link className="active" to="/profile">Profile</Link>
      <Link to="/dashboard">Dashboard</Link>
      <Link to="/my-jobs">My gigs</Link>
      <Link to="/my-skills">My services</Link>
      <Link to="/saved">Saved</Link>
    </div>
  )

  // ───────────── VIEW MODE (like a social profile) ─────────────
  if (!editing && snapshot) {
    return (
      <div className="mk-page">
        <div className="mk-container mk-narrow">
          {tabs}
          {message && <p className="mk-success mk-saved-banner" role="status">✔ {message}</p>}
          <ProfileView data={snapshot} user={user} verificationOpen={verificationOpen} onEdit={startEditing} />
        </div>
      </div>
    )
  }

  // ───────────── EDIT MODE ─────────────
  const remote = form.district === REMOTE_LOCATION

  return (
    <div className="mk-page">
      <div className="mk-container mk-narrow">
        {tabs}

        <h1 className="mk-title">{hasProfile ? 'Edit profile' : 'Create your profile'}</h1>
        <p className="mk-subtitle">
          One account for working and hiring. A complete profile gets more replies.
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

          <VerificationBlock form={form} set={set} open={verificationOpen} />

          {error && <p className="mk-error" role="alert">{error}</p>}

          <div className="mk-row mk-form-actions">
            <button className="mk-btn mk-btn-primary mk-btn-lg" disabled={saving}>
              {saving ? 'Saving…' : hasProfile ? 'Save changes' : 'Save profile'}
            </button>
            {hasProfile && (
              <button type="button" className="mk-btn mk-btn-lg" onClick={cancelEditing} disabled={saving}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}

// Verification is a paid feature planned for later, so for now the request form is switched off
// (an admin can turn it on in Admin → Site settings). Existing badges are never affected.
function VerificationBlock({ form, set, open }) {
  const status = form.verificationStatus

  return (
    <div className="mk-verify">
      <div className="mk-verify-head">
        <b>Verification</b>
        <span className={`mk-vstatus mk-vstatus-${status}`}>
          {status === 'verified' ? '✔ ' : ''}{VERIFICATION_STATUS[status]}
        </span>
      </div>

      {status === 'verified' && <small>Your profile shows a Verified badge.</small>}
      {status === 'pending' && <small>An administrator is reviewing your details. You will see the badge once approved.</small>}

      {!open && status !== 'verified' && status !== 'pending' && (
        <small>Paid verification is coming soon. It will give your profile a Verified badge and build more trust.</small>
      )}

      {open && ['none', 'rejected'].includes(status) && (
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
  )
}

// What the owner sees after saving: the profile as other people see it, plus an Edit button.
function ProfileView({ data, user, verificationOpen, onEdit }) {
  const skills = parseSkillList(data.skillsText)
  const portfolio = parsePortfolio(data.portfolioText)
  const business = data.profileType === 'business'
  const displayName = business && data.businessName ? data.businessName : data.name
  const location = formatLocation(data.district, data.town)

  const strength = profileCompleteness({
    name: data.name,
    hasPhoto: Boolean(user.photoURL),
    headline: data.headline,
    bio: data.bio,
    district: data.district,
    skills,
    portfolio,
  })

  return (
    <>
      <section className="mk-pv">
        <div className="mk-pv-cover" aria-hidden="true" />

        <div className="mk-pv-body">
          <div className="mk-pv-top">
            {user.photoURL ? (
              <img className="mk-pv-avatar" src={user.photoURL} alt="" referrerPolicy="no-referrer" />
            ) : (
              <span className="mk-pv-avatar mk-pv-initial" aria-hidden="true">{(displayName || '?')[0].toUpperCase()}</span>
            )}

            <div className="mk-pv-actions">
              <button type="button" className="mk-btn mk-btn-primary" onClick={onEdit}>✎ Edit profile</button>
              {data.listed && <Link className="mk-btn" to={`/u/${user.uid}`}>View public profile</Link>}
            </div>
          </div>

          <h1 className="mk-pv-name">
            {displayName}
            {data.verificationStatus === 'verified' && <span className="mk-verified" title="Verified">✔ Verified</span>}
          </h1>
          {data.headline && <p className="mk-pv-headline">{data.headline}</p>}

          <div className="mk-chips">
            <span className="mk-chip">{PROFILE_TYPES[data.profileType]}</span>
            {location && <span className="mk-chip">📍 {location}</span>}
            <span className={`mk-chip mk-avail mk-avail-${data.availabilityStatus}`}>{AVAILABILITY_STATUS[data.availabilityStatus]}</span>
            <span className="mk-chip">{WORK_MODES[data.workMode]}</span>
          </div>
        </div>
      </section>

      {strength.percent < 100 && (
        <section className="mk-card mk-strength">
          <div className="mk-strength-head">
            <b>Profile strength: {strengthLabel(strength.percent)}</b>
            <span>{strength.percent}%</span>
          </div>
          <div className="mk-meter" role="progressbar" aria-valuenow={strength.percent} aria-valuemin={0} aria-valuemax={100}>
            <i style={{ width: `${strength.percent}%` }} />
          </div>
          <ul className="mk-tips">
            {strength.missing.slice(0, 3).map(tip => <li key={tip}>{tip}</li>)}
          </ul>
          <button type="button" className="mk-link-btn" onClick={onEdit}>Complete my profile →</button>
        </section>
      )}

      <section className="mk-card">
        <h2 className="mk-h2">About</h2>
        {data.bio ? <p className="mk-prewrap">{data.bio}</p> : <p className="mk-muted">You have not written anything yet. <button type="button" className="mk-link-btn" onClick={onEdit}>Add a short bio</button></p>}
      </section>

      <section className="mk-card">
        <h2 className="mk-h2">Skills</h2>
        {skills.length ? (
          <div className="mk-chips">{skills.map(skill => <span key={skill} className="mk-chip mk-chip-skill">{skill}</span>)}</div>
        ) : (
          <p className="mk-muted">No skills added yet.</p>
        )}
      </section>

      <section className="mk-card">
        <h2 className="mk-h2">Details</h2>
        <dl className="mk-pv-details">
          <dt>I want to</dt><dd>{ACCOUNT_FOCUS[data.accountFocus]}</dd>
          <dt>Work preference</dt><dd>{WORK_MODES[data.workMode]}</dd>
          <dt>Talent directory</dt><dd>{data.listed ? 'Listed: people can find you' : 'Hidden: only you can see this profile'}</dd>
          <dt>Verification</dt>
          <dd>
            {VERIFICATION_STATUS[data.verificationStatus]}
            {!verificationOpen && data.verificationStatus !== 'verified' && <span className="mk-muted"> · Paid verification coming soon</span>}
          </dd>
        </dl>
      </section>

      {portfolio.length > 0 && (
        <section className="mk-card">
          <h2 className="mk-h2">Portfolio</h2>
          <ul className="mk-links">
            {portfolio.map(link => (
              <li key={link.url}>
                <a href={link.url} target="_blank" rel="noopener noreferrer nofollow">{link.label || link.url}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}