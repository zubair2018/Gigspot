import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  getApplicationsForOwner,
  getMyApplications,
  getMyJobs,
  getProfile,
  setAvailableToday,
} from '../firebase/db'
import { getMyInvitations, openInviteChat, respondToInvitation } from '../firebase/trust'
import { APPLICATION_LABELS, INVITE_LABELS } from '../shared/constants'
import { isAvailableToday } from '../shared/chat'
import { money, timeAgo } from '../shared/format'

const when = value => {
  const date = value?.toDate ? value.toDate() : null
  return date ? date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''
}

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [state, setState] = useState({ loading: true, error: '', gigs: [], received: [], sent: [], profile: null })
  const [invites, setInvites] = useState({ received: [], sent: [] })
  const [inviteError, setInviteError] = useState('')

  useEffect(() => {
    let mounted = true

    async function load() {
      try {
        const [gigPage, received, sent, profile, invitations] = await Promise.all([
          getMyJobs(user.uid, null, 50),
          getApplicationsForOwner(user.uid).catch(() => []),
          getMyApplications(user.uid).catch(() => []),
          getProfile(user.uid).catch(() => null),
          getMyInvitations(user.uid).catch(() => ({ received: [], sent: [] })),
        ])
        if (mounted) {
          setState({ loading: false, error: '', gigs: gigPage.items, received, sent, profile })
          setInvites(invitations)
        }
      } catch (error) {
        console.error('Dashboard error:', error)
        if (mounted) setState(previous => ({ ...previous, loading: false, error: 'Could not load your dashboard. Please try again.' }))
      }
    }

    load()
    return () => { mounted = false }
  }, [user.uid])

  const { gigs, received, sent, profile } = state
  const [todayOverride, setTodayOverride] = useState(null)
  const [todayBusy, setTodayBusy] = useState(false)
  const availableNow = todayOverride !== null ? todayOverride : isAvailableToday(profile)

  async function toggleToday() {
    setTodayBusy(true)
    setInviteError('')
    try {
      await setAvailableToday(user.uid, !availableNow)
      setTodayOverride(!availableNow)
    } catch (error) {
      console.error('Availability error:', error)
      setInviteError('Could not update your availability. Please try again.')
    } finally {
      setTodayBusy(false)
    }
  }

  const perGig = useMemo(() => {
    const counts = {}
    received.forEach(item => {
      counts[item.gigId] ||= { total: 0, pending: 0 }
      counts[item.gigId].total += 1
      if (item.status === 'pending') counts[item.gigId].pending += 1
    })
    return counts
  }, [received])

  async function answer(invitation, status) {
    setInviteError('')
    try {
      await respondToInvitation(invitation, status)
      setInvites(current => ({
        ...current,
        received: current.received.map(item => (item.id === invitation.id ? { ...item, status } : item)),
      }))
    } catch (error) {
      console.error('Invitation reply error:', error)
      setInviteError('Could not save your reply. Please try again.')
    }
  }

  async function openChat(invitation) {
    setInviteError('')
    try {
      const chatId = await openInviteChat(invitation, user)
      navigate(`/chat/${chatId}`)
    } catch (error) {
      console.error('Invite chat error:', error)
      setInviteError('Could not open the chat. Please try again.')
    }
  }

  const pendingInvites = invites.received.filter(item => item.status === 'pending')
  const toReview = received.filter(item => item.status === 'pending')
  const liveGigs = gigs.filter(gig => gig.status === 'published')

  if (state.loading) return <div className="mk-page"><p className="mk-muted mk-center">Loading dashboard…</p></div>

  return (
    <div className="mk-page">
      <div className="mk-container">
        <div className="mk-tabs" role="navigation" aria-label="Account">
          <Link to="/profile">Profile</Link>
          <Link className="active" to="/dashboard">Dashboard</Link>
          <Link to="/notifications">Notifications</Link>
          <Link to="/my-jobs">My gigs</Link>
          <Link to="/my-skills">My services</Link>
          <Link to="/saved">Saved</Link>
        </div>

        <h1 className="mk-title">Hello, {(user.displayName || 'there').split(' ')[0]} 👋</h1>
        <p className="mk-subtitle">Everything you are working on, in one place.</p>

        {state.error && <p className="mk-error" role="alert">{state.error}</p>}

        {!profile && (
          <div className="mk-card mk-callout">
            <div>
              <h3>Complete your profile</h3>
              <p className="mk-muted">Add your district, skills and availability so people can find and trust you.</p>
            </div>
            <Link className="mk-btn mk-btn-primary" to="/profile">Create profile</Link>
          </div>
        )}

        {profile && (
          <div className="mk-card mk-callout mk-today">
            <div>
              <h3>⚡ {availableNow ? 'You are showing as available today' : 'Free to take work today?'}</h3>
              <p className="mk-muted">
                {availableNow
                  ? 'People hiring in your area can see you on the “Available today” board until midnight.'
                  : 'Switch it on and people hiring nearby see you on the “Available today” board. It turns itself off at midnight.'}
              </p>
              {!profile.listed && (
                <p className="mk-warning">Your profile is hidden. Turn on “List me in the talent directory” in your profile so people can see you.</p>
              )}
            </div>
            <button className={`mk-btn ${availableNow ? '' : 'mk-btn-primary'}`} disabled={todayBusy} onClick={toggleToday}>
              {todayBusy ? '…' : availableNow ? 'Turn off' : "I'm available today"}
            </button>
          </div>
        )}

        <div className="mk-stats">
          <div className="mk-card mk-stat"><small>Live gigs</small><b>{liveGigs.length}</b></div>
          <div className={`mk-card mk-stat ${toReview.length ? 'mk-stat-alert' : ''}`}><small>Applicants to review</small><b>{toReview.length}</b></div>
          <div className={`mk-card mk-stat ${pendingInvites.length ? 'mk-stat-alert' : ''}`}><small>Invitations to answer</small><b>{pendingInvites.length}</b></div>
          <div className="mk-card mk-stat"><small>Applications sent</small><b>{sent.length}</b></div>
          <div className="mk-card mk-stat"><small>Accepted</small><b>{sent.filter(item => item.status === 'accepted').length}</b></div>
        </div>

        {(invites.received.length > 0 || invites.sent.length > 0) && (
          <section className="mk-card">
            <div className="mk-section-head">
              <h2 className="mk-h2">QuickHire invitations</h2>
            </div>
            {inviteError && <p className="mk-error" role="alert">{inviteError}</p>}

            <ul className="mk-list">
              {invites.received.map(item => (
                <li key={item.id}>
                  <div className="mk-list-main">
                    <Link to={`/u/${item.fromUid}`}><b>{item.fromName}</b></Link> invited you
                    {item.gigId ? <> to <Link to={`/job/${item.gigId}`}>{item.title}</Link></> : null}
                    <span className="mk-prewrap mk-small">{item.message}</span>
                    <span className="mk-muted mk-small">{timeAgo(item.createdAt)}</span>
                  </div>
                  {item.status === 'pending' ? (
                    <div className="mk-row">
                      <button className="mk-btn mk-btn-primary mk-btn-sm" onClick={() => answer(item, 'accepted')}>Accept</button>
                      <button className="mk-btn mk-btn-sm" onClick={() => answer(item, 'declined')}>Decline</button>
                    </div>
                  ) : (
                    <div className="mk-row">
                      <span className={`mk-status mk-status-${item.status === 'accepted' ? 'accepted' : 'rejected'}`}>{INVITE_LABELS[item.status]}</span>
                      {item.status === 'accepted' && <button className="mk-btn mk-btn-sm" onClick={() => openChat(item)}>Message</button>}
                    </div>
                  )}
                </li>
              ))}

              {invites.sent.map(item => (
                <li key={item.id}>
                  <div className="mk-list-main">
                    You invited <Link to={`/u/${item.toUid}`}><b>{item.toName}</b></Link>
                    <span className="mk-muted mk-small">{item.title} · {timeAgo(item.createdAt)}</span>
                  </div>
                  <div className="mk-row">
                    <span className={`mk-status mk-status-${item.status === 'accepted' ? 'accepted' : item.status === 'declined' ? 'rejected' : 'pending'}`}>{INVITE_LABELS[item.status]}</span>
                    {item.status === 'accepted' && <button className="mk-btn mk-btn-sm" onClick={() => openChat(item)}>Message</button>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mk-two-col">
          <section className="mk-card">
            <div className="mk-section-head">
              <h2 className="mk-h2">My gigs</h2>
              <Link className="mk-btn mk-btn-primary mk-btn-sm" to="/post-job">+ Post gig</Link>
            </div>

            {gigs.length === 0 ? (
              <p className="mk-muted">You have not posted a gig yet.</p>
            ) : (
              <ul className="mk-list">
                {gigs.filter(gig => gig.status !== 'deleted').map(gig => {
                  const counts = perGig[gig.id] || { total: 0, pending: 0 }
                  return (
                    <li key={gig.id}>
                      <div className="mk-list-main">
                        <Link to={`/job/${gig.id}`}><b>{gig.title}</b></Link>
                        <span className="mk-muted mk-small">{gig.location} · {gig.status} · {Number(gig.applicantsCount || 0)} applied</span>
                      </div>
                      <Link className="mk-btn mk-btn-sm" to={`/gig/${gig.id}/applicants`}>
                        {counts.total} applicant{counts.total === 1 ? '' : 's'}
                        {counts.pending > 0 && <span className="mk-dot">{counts.pending} new</span>}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <section className="mk-card">
            <div className="mk-section-head">
              <h2 className="mk-h2">My applications</h2>
              <Link className="mk-btn mk-btn-sm" to="/explore">Find gigs</Link>
            </div>

            {sent.length === 0 ? (
              <p className="mk-muted">You have not applied to anything yet. Applying is free.</p>
            ) : (
              <ul className="mk-list">
                {sent.map(item => (
                  <li key={item.id}>
                    <div className="mk-list-main">
                      <Link to={`/job/${item.gigId}`}><b>{item.gigTitle}</b></Link>
                      <span className="mk-muted mk-small">Applied {when(item.createdAt)} · {money(item.expectedPrice)}</span>
                    </div>
                    <div className="mk-row">
                      {item.status === 'completed' && <Link className="mk-btn mk-btn-sm" to={`/job/${item.gigId}`}>Review</Link>}
                      <span className={`mk-status mk-status-${item.status}`}>{APPLICATION_LABELS[item.status]}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}