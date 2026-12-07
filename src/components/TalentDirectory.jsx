import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { listProfiles } from '../firebase/db'
import { AVAILABILITY_STATUS, WORK_MODES, formatLocation } from '../shared/constants'
import { isAvailableToday } from '../shared/chat'
import { matchesProfileSearch } from '../shared/search'

const MAX_AUTO_LOADED = 200

export function ProfileCard({ profile }) {
  const displayName = profile.profileType === 'business' && profile.businessName ? profile.businessName : profile.name

  return (
    <Link to={`/u/${profile.id || profile.uid}`} className="mk-card mk-profile-card">
      <div className="mk-profile-card-top">
        {profile.photo
          ? <img className="mk-avatar" src={profile.photo} alt="" referrerPolicy="no-referrer" loading="lazy" />
          : <span className="mk-avatar" aria-hidden="true">{displayName.charAt(0).toUpperCase()}</span>}

        <div>
          <h3>
            {displayName}
            {profile.verificationStatus === 'verified' && <span className="mk-verified" title="Verified">✔</span>}
          </h3>
          <p className="mk-muted mk-small">📍 {formatLocation(profile.district, profile.town)}</p>
        </div>
      </div>

      {profile.headline && <p className="mk-headline">{profile.headline}</p>}

      <div className="mk-chips">
        {isAvailableToday(profile) && <span className="mk-chip mk-avail-now">⚡ Available today</span>}
        <span className={`mk-chip mk-avail mk-avail-${profile.availabilityStatus}`}>
          {AVAILABILITY_STATUS[profile.availabilityStatus]}
        </span>
        {(profile.skills || []).slice(0, 3).map(skill => <span key={skill} className="mk-chip">{skill}</span>)}
      </div>
    </Link>
  )
}

export default function TalentDirectory({ query = '', district = 'All', onDistrictChange, districtOptions }) {
  const [items, setItems] = useState([])
  const [cursor, setCursor] = useState(null)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [availability, setAvailability] = useState('All')
  const [workMode, setWorkMode] = useState('All')

  const load = useCallback(async (reset = true, from = null) => {
    if (reset) setLoading(true)
    else setLoadingMore(true)
    setError('')

    try {
      const page = await listProfiles(reset ? null : from, 24)
      setItems(current => (reset ? page.items : [...current, ...page.items]))
      setCursor(page.cursor)
      setHasMore(page.hasMore)
    } catch (err) {
      console.error('Talent load error:', err)
      setError(
        err.code === 'failed-precondition'
          ? 'The talent index is still building. Try again in a few minutes.'
          : 'Could not load talent. Please try again.',
      )
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [])

  useEffect(() => { load(true) }, [load])

  const filters = { query, district, availability, workMode }
  const filtersActive = Boolean(query.trim() || district !== 'All' || availability !== 'All' || workMode !== 'All')

  const visible = useMemo(
    () => items.filter(item => matchesProfileSearch(item, filters)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, query, district, availability, workMode],
  )

  // While filtering, quietly fetch more pages so matches are not missed.
  useEffect(() => {
    if (filtersActive && hasMore && !loading && !loadingMore && items.length < MAX_AUTO_LOADED) {
      load(false, cursor)
    }
  }, [filtersActive, hasMore, loading, loadingMore, items.length, cursor, load])

  return (
    <div>
      <div className="mk-filters mk-filters-compact">
        <select value={district} onChange={event => onDistrictChange?.(event.target.value)} aria-label="District">
          <option value="All">All districts</option>
          {districtOptions.map(item => <option key={item} value={item}>{item}</option>)}
        </select>

        <select value={availability} onChange={event => setAvailability(event.target.value)} aria-label="Availability">
          <option value="All">Any availability</option>
          {Object.entries(AVAILABILITY_STATUS).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
        </select>

        <select value={workMode} onChange={event => setWorkMode(event.target.value)} aria-label="Work mode">
          <option value="All">Any work mode</option>
          {Object.entries(WORK_MODES).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
        </select>
      </div>

      {error ? (
        <div className="mk-card mk-error-card" role="alert">
          <p>{error}</p>
          <button className="mk-btn" onClick={() => load(true)}>Try again</button>
        </div>
      ) : loading ? (
        <p className="mk-muted mk-center">Loading talent…</p>
      ) : visible.length === 0 ? (
        <div className="mk-empty">
          <h3>{filtersActive ? 'No one matches yet' : 'No public profiles yet'}</h3>
          <p>{filtersActive ? 'Try other keywords or clear a filter.' : 'Be the first — complete your profile and list yourself.'}</p>
          {!filtersActive && <Link className="mk-btn mk-btn-primary" to="/profile">Create my profile</Link>}
        </div>
      ) : (
        <div className="mk-grid-cards">
          {visible.map(profile => <ProfileCard key={profile.id} profile={profile} />)}
        </div>
      )}

      {!loading && !error && hasMore && !filtersActive && (
        <p className="mk-center">
          <button className="mk-btn" onClick={() => load(false, cursor)} disabled={loadingMore}>
            {loadingMore ? 'Loading…' : 'Load more'}
          </button>
        </p>
      )}
    </div>
  )
}