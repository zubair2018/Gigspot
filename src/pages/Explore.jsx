import { useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import JobCard from '../components/JobCard'
import TalentDirectory from '../components/TalentDirectory'
import { useMarketplace } from '../hooks/useMarketplace'
import {
  CATEGORIES,
  DISTRICT_OPTIONS,
  GIG_TYPES,
  WORK_MODES,
  subcategoriesFor,
} from '../shared/constants'
import { matchesListingSearch, sortListings } from '../shared/search'

const TABS = [
  { id: 'gigs', label: 'Gigs' },
  { id: 'services', label: 'Services' },
  { id: 'talent', label: 'Talent' },
]

const MAX_AUTO_LOADED = 200

export default function Explore() {
  const [params, setParams] = useSearchParams()

  const tab = TABS.some(item => item.id === params.get('tab')) ? params.get('tab') : 'gigs'
  const query = params.get('q') || ''
  const category = params.get('category') || 'All'
  const subcategory = params.get('subcategory') || 'All'
  const district = params.get('district') || 'All'
  const gigType = params.get('gigType') || 'All'
  const workMode = params.get('workMode') || 'All'
  const budget = params.get('budget') || ''
  const urgentOnly = params.get('urgent') === '1'
  const includeRemote = params.get('remote') === '1'
  const sort = ['newest', 'urgent', 'price-low', 'price-high'].includes(params.get('sort')) ? params.get('sort') : 'newest'

  const {
    jobs, skills, jobsLoading, skillsLoading, jobsError, skillsError,
    hasMore, loadingMore, loadMore, refresh,
  } = useMarketplace()

  const isGigs = tab === 'gigs'
  const source = isGigs ? jobs : skills
  const loading = isGigs ? jobsLoading : skillsLoading
  const error = isGigs ? jobsError : skillsError
  const sourceKey = isGigs ? 'jobs' : 'skills'

  const filtersActive = Boolean(
    query.trim() || category !== 'All' || subcategory !== 'All' || district !== 'All' ||
    gigType !== 'All' || workMode !== 'All' || budget || urgentOnly,
  )

  const results = useMemo(() => {
    const filters = {
      query, category, subcategory, district, includeRemote,
      gigType: isGigs ? gigType : 'All',
      workMode, budgetMax: budget, urgentOnly: isGigs && urgentOnly,
    }
    return sortListings(source.filter(item => matchesListingSearch(item, filters)), sort)
  }, [source, query, category, subcategory, district, includeRemote, gigType, workMode, budget, urgentOnly, sort, isGigs])

  // While filtering, quietly fetch remaining pages so matches are not missed.
  useEffect(() => {
    if (tab === 'talent' || !filtersActive) return
    if (hasMore[sourceKey] && !loading && !loadingMore[sourceKey] && source.length < MAX_AUTO_LOADED) {
      loadMore(sourceKey)
    }
  }, [tab, filtersActive, hasMore, loading, loadingMore, source.length, sourceKey, loadMore])

  function update(name, value) {
    const next = new URLSearchParams(params)
    if (value && value !== 'All') next.set(name, value)
    else next.delete(name)
    if (name === 'category') next.delete('subcategory')
    setParams(next, { replace: true })
  }

  function setTab(id) {
    const next = new URLSearchParams()
    if (id !== 'gigs') next.set('tab', id)
    if (query) next.set('q', query)
    setParams(next)
  }

  const heading = {
    gigs: 'Find gigs near you',
    services: 'Find local services',
    talent: 'Discover local talent',
  }[tab]

  return (
    <div className="mk-page">
      <div className="mk-container">
        <h1 className="mk-title">{heading}</h1>

        <div className="mk-tabs" role="tablist">
          {TABS.map(item => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={tab === item.id ? 'active' : ''}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mk-filters">
          <input
            type="search"
            className="mk-filter-search"
            value={query}
            onChange={event => update('q', event.target.value)}
            placeholder={tab === 'talent' ? 'Search name, skill or business' : 'Search gigs, skills or places'}
            maxLength={100}
            aria-label="Search"
          />

          {tab !== 'talent' && (
            <>
              <select value={category} onChange={event => update('category', event.target.value)} aria-label="Category">
                <option value="All">All categories</option>
                {CATEGORIES.map(item => <option key={item}>{item}</option>)}
              </select>

              <select
                value={subcategory}
                onChange={event => update('subcategory', event.target.value)}
                disabled={category === 'All'}
                aria-label="Kind of work"
              >
                <option value="All">{category === 'All' ? 'Pick a category first' : 'Any kind of work'}</option>
                {category !== 'All' && subcategoriesFor(category).map(item => <option key={item}>{item}</option>)}
              </select>

              <select value={district} onChange={event => update('district', event.target.value)} aria-label="District">
                <option value="All">All of J&amp;K</option>
                {DISTRICT_OPTIONS.map(item => <option key={item}>{item}</option>)}
              </select>

              {isGigs && (
                <select value={gigType} onChange={event => update('gigType', event.target.value)} aria-label="Gig type">
                  <option value="All">Any gig type</option>
                  {Object.entries(GIG_TYPES).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
                </select>
              )}

              <select value={workMode} onChange={event => update('workMode', event.target.value)} aria-label="Work mode">
                <option value="All">Any work mode</option>
                {Object.entries(WORK_MODES).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
              </select>

              <input
                type="number"
                min="0"
                value={budget}
                onChange={event => update('budget', event.target.value)}
                placeholder="Max budget (₹)"
                aria-label="Maximum budget"
              />

              <select value={sort} onChange={event => update('sort', event.target.value)} aria-label="Sort">
                <option value="newest">Newest first</option>
                {isGigs && <option value="urgent">Urgent first</option>}
                <option value="price-low">Lowest price</option>
                <option value="price-high">Highest price</option>
              </select>
            </>
          )}
        </div>

        {tab !== 'talent' && (
          <div className="mk-filter-toggles">
            {isGigs && (
              <label className="mk-toggle">
                <input type="checkbox" checked={urgentOnly} onChange={event => update('urgent', event.target.checked ? '1' : '')} />
                ⚡ Urgent only
              </label>
            )}
            <label className="mk-toggle">
              <input type="checkbox" checked={includeRemote} onChange={event => update('remote', event.target.checked ? '1' : '')} />
              Include remote work in my district
            </label>
            {filtersActive && (
              <button type="button" className="mk-link-btn" onClick={() => setParams(tab === 'gigs' ? {} : { tab })}>
                Clear all filters
              </button>
            )}
          </div>
        )}

        {tab === 'talent' ? (
          <TalentDirectory
            query={query}
            district={district}
            districtOptions={DISTRICT_OPTIONS}
            onDistrictChange={value => update('district', value)}
          />
        ) : error ? (
          <div className="mk-card mk-error-card" role="alert">
            <p>{error}</p>
            <button className="mk-btn" onClick={refresh}>Try again</button>
          </div>
        ) : loading ? (
          <p className="mk-muted mk-center">Loading…</p>
        ) : (
          <>
            <p className="mk-count" aria-live="polite">
              {results.length} {results.length === 1 ? 'result' : 'results'}
              {loadingMore[sourceKey] && filtersActive ? ' · checking more…' : ''}
            </p>

            {results.length === 0 ? (
              <div className="mk-empty">
                <h3>{filtersActive ? 'Nothing matches your filters' : isGigs ? 'No gigs posted yet' : 'No services yet'}</h3>
                <p>{filtersActive ? 'Try fewer filters or a different district.' : 'Be the first to post one — it is free.'}</p>
              </div>
            ) : (
              <div className="mk-grid-cards">
                {results.map(item => <JobCard key={item.id} job={item} />)}
              </div>
            )}

            {hasMore[sourceKey] && !filtersActive && (
              <p className="mk-center">
                <button className="mk-btn" onClick={() => loadMore(sourceKey)} disabled={loadingMore[sourceKey]}>
                  {loadingMore[sourceKey] ? 'Loading…' : 'Load more'}
                </button>
              </p>
            )}
          </>
        )}
      </div>
    </div>
  )
}