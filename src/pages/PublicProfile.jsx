import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import InviteButton from '../components/InviteButton'
import JobCard from '../components/JobCard'
import ReportButton from '../components/ReportButton'
import { Stars } from '../components/ReviewBox'
import { useAuth } from '../context/AuthContext'
import { getProfile, getPublicListingsByUser, startDirectChat } from '../firebase/db'
import { blockUser, getBlockedIds, getReviewsFor, unblockUser } from '../firebase/trust'
import { AVAILABILITY_STATUS, ACCOUNT_FOCUS, WORK_MODES, formatLocation } from '../shared/constants'
import { averageRating, timeAgo } from '../shared/format'
import { isAvailableToday } from '../shared/chat'

function safeUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null
  } catch {
    return null
  }
}

export default function PublicProfile() {
  const { uid } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [messaging, setMessaging] = useState(false)
  const [reviews, setReviews] = useState([])
  const [blocked, setBlocked] = useState(false)
  const [blockError, setBlockError] = useState('')
  const [profile, setProfile] = useState(undefined)
  const [gigs, setGigs] = useState([])
  const [services, setServices] = useState([])

  useEffect(() => {
    let mounted = true
    setProfile(undefined)

    async function load() {
      try {
        const found = await getProfile(uid)
        if (!mounted) return
        setProfile(found)

        if (found) {
          const [jobList, skillList] = await Promise.all([
            getPublicListingsByUser('jobs', uid).catch(() => []),
            getPublicListingsByUser('skills', uid).catch(() => []),
          ])
          if (mounted) {
            setGigs(jobList)
            setServices(skillList)
          }

          getReviewsFor(uid).then(list => mounted && setReviews(list)).catch(() => {})

          if (user && user.uid !== uid) {
            getBlockedIds(user.uid).then(ids => mounted && setBlocked(ids.includes(uid))).catch(() => {})
          }
        }
      } catch {
        if (mounted) setProfile(null)
      }
    }

    load()
    return () => { mounted = false }
  }, [uid, user])

  async function messageThem() {
    if (!user) return navigate(`/signin?returnTo=${encodeURIComponent(window.location.pathname)}`)
    if (!user.emailVerified) return navigate(`/verify-email?returnTo=${encodeURIComponent(window.location.pathname)}`)

    setMessaging(true)
    setBlockError('')
    try {
      const chatId = await startDirectChat(user, { uid, name: profile.name })
      navigate(`/chat/${chatId}`)
    } catch (error) {
      console.error('Direct chat error:', error)
      setBlockError('Could not open the chat. They may have blocked messages from you, or their profile is private.')
    } finally {
      setMessaging(false)
    }
  }

  async function toggleBlock() {
    setBlockError('')
    try {
      if (blocked) {
        await unblockUser(user.uid, uid)
        setBlocked(false)
      } else if (window.confirm('Block this person? They will not be able to message you, apply to your gigs or invite you.')) {
        await blockUser(user.uid, uid)
        setBlocked(true)
      }
    } catch (error) {
      console.error('Block error:', error)
      setBlockError('Could not update the block. Please try again.')
    }
  }

  if (profile === undefined) return <div className="mk-page"><p className="mk-muted mk-center">Loading…</p></div>

  if (!profile) {
    return (
      <div className="mk-page">
        <div className="mk-container mk-narrow mk-center">
          <h1 className="mk-title">Profile not available</h1>
          <p className="mk-subtitle">This person has not made a public profile.</p>
          <Link className="mk-btn mk-btn-primary" to="/explore?tab=talent">Browse talent</Link>
        </div>
      </div>
    )
  }

  const displayName = profile.profileType === 'business' && profile.businessName ? profile.businessName : profile.name
  const isVerified = profile.verificationStatus === 'verified'
  const rating = averageRating(reviews)
  const isMe = user?.uid === uid
  const hiresCompleted = reviews.filter(item => item.reviewerRole === 'freelancer').length
  const canBeInvited = !isMe && profile.availabilityStatus !== 'away' && profile.accountFocus !== 'hire'

  return (
    <div className="mk-page">
      <div className="mk-container">
        <section className="mk-card mk-profile-head">
          {profile.photo
            ? <img className="mk-avatar mk-avatar-xl" src={profile.photo} alt="" referrerPolicy="no-referrer" />
            : <span className="mk-avatar mk-avatar-xl" aria-hidden="true">{displayName.charAt(0).toUpperCase()}</span>}

          <div className="mk-profile-main">
            <h1 className="mk-title mk-title-sm">
              {displayName}
              {isVerified && <span className="mk-verified" title="Checked by a Gigspot administrator">✔ Verified</span>}
            </h1>
            {profile.profileType === 'business' && <p className="mk-muted">Business · run by {profile.name}</p>}
            {profile.headline && <p className="mk-headline">{profile.headline}</p>}

            <div className="mk-chips">
              <span className="mk-chip">📍 {formatLocation(profile.district, profile.town)}</span>
              <span className="mk-chip">{WORK_MODES[profile.workMode]}</span>
              {isAvailableToday(profile) && <span className="mk-chip mk-avail-now">⚡ Available today</span>}
              <span className={`mk-chip mk-avail mk-avail-${profile.availabilityStatus}`}>
                {AVAILABILITY_STATUS[profile.availabilityStatus]}
              </span>
              <span className="mk-chip">{ACCOUNT_FOCUS[profile.accountFocus]}</span>
            </div>

            {reviews.length > 0 && (
              <p className="mk-rating">
                <Stars value={rating} /> <b>{rating.toFixed(1)}</b>
                <span className="mk-muted"> · {reviews.length} review{reviews.length === 1 ? '' : 's'}</span>
              </p>
            )}

            {profile.profileType === 'business' && (
              <p className="mk-muted mk-small">
                Hiring history: {hiresCompleted} completed gig{hiresCompleted === 1 ? '' : 's'} reviewed · {gigs.length} open now
              </p>
            )}

            {!isMe && (
              <div className="mk-row mk-profile-actions">
                <button type="button" className="mk-btn mk-btn-primary" onClick={messageThem} disabled={messaging}>
                  {messaging ? 'Opening…' : '💬 Message'}
                </button>
                {canBeInvited && <InviteButton profile={profile} className="mk-btn" />}
                {user && (
                  <button type="button" className="mk-link-btn" onClick={toggleBlock}>
                    {blocked ? 'Unblock' : '⛔ Block'}
                  </button>
                )}
                <ReportButton targetType="user" targetId={uid} targetOwnerUid={uid} targetTitle={displayName} />
              </div>
            )}
            {blockError && <p className="mk-error" role="alert">{blockError}</p>}
          </div>
        </section>

        {profile.bio && (
          <section className="mk-card">
            <h2 className="mk-h2">About</h2>
            <p className="mk-prewrap">{profile.bio}</p>
          </section>
        )}

        {profile.skills?.length > 0 && (
          <section className="mk-card">
            <h2 className="mk-h2">Skills</h2>
            <div className="mk-chips">
              {profile.skills.map(skill => <span key={skill} className="mk-chip">{skill}</span>)}
            </div>
          </section>
        )}

        {profile.portfolio?.length > 0 && (
          <section className="mk-card">
            <h2 className="mk-h2">Portfolio</h2>
            <ul className="mk-links">
              {profile.portfolio.map((item, index) => {
                const href = safeUrl(item.url)
                return href ? (
                  <li key={`${href}-${index}`}>
                    <a href={href} target="_blank" rel="noopener noreferrer nofollow">{item.label || href}</a>
                  </li>
                ) : null
              })}
            </ul>
            <p className="mk-muted mk-small">Links are added by the owner and do not verify identity or credentials.</p>
          </section>
        )}

        {reviews.length > 0 && (
          <section className="mk-card">
            <h2 className="mk-h2">Reviews from completed gigs</h2>
            <ul className="mk-reviews">
              {reviews.slice(0, 10).map(review => (
                <li key={review.id}>
                  <div className="mk-row">
                    <Stars value={review.rating} size={14} />
                    <b>{review.reviewerName}</b>
                    <span className="mk-muted mk-small">
                      {review.reviewerRole === 'client' ? 'as a client' : 'as a worker'} · {review.gigTitle} · {timeAgo(review.createdAt)}
                    </span>
                  </div>
                  {review.comment && <p className="mk-prewrap">{review.comment}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}

        {services.length > 0 && (
          <section className="mk-section">
            <h2 className="mk-h2">Services offered</h2>
            <div className="mk-grid-cards">
              {services.map(item => <JobCard key={item.id} job={item} />)}
            </div>
          </section>
        )}

        {gigs.length > 0 && (
          <section className="mk-section">
            <h2 className="mk-h2">Open gigs</h2>
            <div className="mk-grid-cards">
              {gigs.map(item => <JobCard key={item.id} job={item} />)}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}