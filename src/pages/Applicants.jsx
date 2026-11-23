import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getGigApplications, getJob, setApplicationStatus, setJobStatus } from '../firebase/db'
import ReviewBox from '../components/ReviewBox'
import { APPLICATION_LABELS } from '../shared/constants'
import { money } from '../shared/format'

const FILTERS = ['all', 'pending', 'shortlisted', 'accepted', 'completed', 'rejected', 'withdrawn']

export default function Applicants() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [gig, setGig] = useState(null)
  const [applications, setApplications] = useState([])
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true

    async function load() {
      try {
        const found = await getJob(id)
        if (!found || found.postedBy?.uid !== user.uid) {
          navigate('/dashboard', { replace: true })
          return
        }
        const list = await getGigApplications(id, user.uid)
        if (mounted) {
          setGig(found)
          setApplications(list)
        }
      } catch (err) {
        console.error('Applicants load error:', err)
        if (mounted) setError('Could not load applicants. Please try again.')
      } finally {
        if (mounted) setLoading(false)
      }
    }

    load()
    return () => { mounted = false }
  }, [id, user.uid, navigate])

  const visible = useMemo(
    () => applications.filter(item => filter === 'all' || item.status === filter),
    [applications, filter],
  )

  async function decide(application, status) {
    setBusyId(application.id)
    setError('')
    try {
      await setApplicationStatus(application, status, user)
      setApplications(current => current.map(item => (item.id === application.id ? { ...item, status } : item)))
    } catch (err) {
      console.error('Decision error:', err)
      setError('Could not update this applicant. Please try again.')
    } finally {
      setBusyId('')
    }
  }

  async function closeGig() {
    if (!window.confirm('Close this gig? It will stop appearing in search.')) return
    try {
      await setJobStatus(id, 'closed')
      setGig(current => ({ ...current, status: 'closed' }))
    } catch (err) {
      console.error('Close gig error:', err)
      setError('Could not close the gig.')
    }
  }

  if (loading) return <div className="mk-page"><p className="mk-muted mk-center">Loading applicants…</p></div>
  if (!gig) return <div className="mk-page"><p className="mk-error mk-center">{error || 'Gig not found.'}</p></div>

  const hasAccepted = applications.some(item => ['accepted', 'completed'].includes(item.status))

  return (
    <div className="mk-page">
      <div className="mk-container mk-narrow-lg">
        <Link to="/dashboard" className="mk-link-btn">← Dashboard</Link>
        <h1 className="mk-title">Applicants</h1>
        <p className="mk-subtitle">
          <Link to={`/job/${gig.id}`}>{gig.title}</Link> · {applications.length} total
        </p>

        {hasAccepted && gig.status === 'published' && (
          <div className="mk-card mk-callout">
            <div>
              <h3>You have accepted someone</h3>
              <p className="mk-muted">Close the gig so it stops receiving applications.</p>
            </div>
            <button className="mk-btn mk-btn-primary" onClick={closeGig}>Close gig</button>
          </div>
        )}

        <div className="mk-tabs">
          {FILTERS.map(item => (
            <button key={item} className={filter === item ? 'active' : ''} onClick={() => setFilter(item)}>
              {item === 'all' ? 'All' : APPLICATION_LABELS[item]}
              {' '}({item === 'all' ? applications.length : applications.filter(a => a.status === item).length})
            </button>
          ))}
        </div>

        {error && <p className="mk-error" role="alert">{error}</p>}

        {visible.length === 0 ? (
          <div className="mk-empty">
            <h3>{applications.length === 0 ? 'No applications yet' : 'Nobody in this group'}</h3>
            <p>{applications.length === 0 ? 'Share your gig and check back soon.' : 'Try another tab.'}</p>
          </div>
        ) : (
          <ul className="mk-applicants">
            {visible.map(application => {
              const closed = ['withdrawn', 'completed'].includes(application.status)
              const busy = busyId === application.id
              return (
                <li key={application.id} className="mk-card mk-applicant">
                  <div className="mk-applicant-top">
                    {application.applicantPhoto
                      ? <img className="mk-avatar" src={application.applicantPhoto} alt="" referrerPolicy="no-referrer" loading="lazy" />
                      : <span className="mk-avatar" aria-hidden="true">{application.applicantName.charAt(0).toUpperCase()}</span>}

                    <div className="mk-applicant-id">
                      <Link to={`/u/${application.applicantUid}`}><b>{application.applicantName}</b></Link>
                      {application.applicantHeadline && <span className="mk-muted mk-small">{application.applicantHeadline}</span>}
                    </div>

                    <span className={`mk-status mk-status-${application.status}`}>{APPLICATION_LABELS[application.status]}</span>
                  </div>

                  <p className="mk-prewrap">{application.proposal}</p>

                  <div className="mk-chips">
                    <span className="mk-chip">Asks {money(application.expectedPrice)}</span>
                    {application.availabilityNote && <span className="mk-chip">{application.availabilityNote}</span>}
                  </div>

                  <div className="mk-row">
                    {application.chatId && !closed && (
                      <Link className="mk-btn mk-btn-sm" to={`/chat/${application.chatId}`}>Message</Link>
                    )}
                    {!closed && application.status !== 'shortlisted' && application.status !== 'accepted' && (
                      <button className="mk-btn mk-btn-sm" disabled={busy} onClick={() => decide(application, 'shortlisted')}>Shortlist</button>
                    )}
                    {!closed && application.status !== 'accepted' && (
                      <button className="mk-btn mk-btn-primary mk-btn-sm" disabled={busy} onClick={() => decide(application, 'accepted')}>Accept</button>
                    )}
                    {!closed && application.status !== 'rejected' && application.status !== 'accepted' && (
                      <button className="mk-btn mk-btn-danger mk-btn-sm" disabled={busy} onClick={() => decide(application, 'rejected')}>Reject</button>
                    )}
                    {application.status === 'accepted' && (
                      <button
                        className="mk-btn mk-btn-primary mk-btn-sm"
                        disabled={busy}
                        onClick={() => window.confirm('Mark this work as completed? You can then review each other.') && decide(application, 'completed')}
                      >
                        ✓ Mark work complete
                      </button>
                    )}
                  </div>

                  {application.status === 'completed' && <ReviewBox application={application} role="client" />}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}