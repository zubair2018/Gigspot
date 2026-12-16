import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import Hero from '../components/Hero'
import Footer from '../components/Footer'
import JobCard from '../components/JobCard'
import { useAuth } from '../context/AuthContext'
import { getFeaturedGigs, getProfile, listAvailableToday } from '../firebase/db'
import { ProfileCard } from '../components/TalentDirectory'
import Slider from '../components/Slider'
import { useMarketplace } from '../hooks/useMarketplace'
import { CATEGORIES, CATEGORY_ICONS } from '../shared/constants'
import { recommendGigs } from '../shared/search'

export default function Home() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { jobs, skills, jobsLoading, skillsLoading, jobsError, skillsError, refresh } = useMarketplace(12)

  const [featured, setFeatured] = useState([])
  const [availableToday, setAvailableToday] = useState([])
  const [profile, setProfile] = useState(undefined)

  // The two extra rows are below the fold, so they load when the browser is idle. The main
  // listings get the connection first, which makes the page feel faster.
  useEffect(() => {
    let mounted = true
    const whenIdle = window.requestIdleCallback || (callback => window.setTimeout(callback, 700))
    const cancelIdle = window.cancelIdleCallback || window.clearTimeout

    const handle = whenIdle(() => {
      getFeaturedGigs(6).then(list => mounted && setFeatured(list)).catch(() => {})
      listAvailableToday(8).then(list => mounted && setAvailableToday(list)).catch(() => {})
    })

    return () => {
      mounted = false
      cancelIdle(handle)
    }
  }, [])

  useEffect(() => {
    let mounted = true

    if (user) {
      getProfile(user.uid).then(found => mounted && setProfile(found)).catch(() => mounted && setProfile(null))
    } else {
      setProfile(undefined)
    }

    return () => { mounted = false }
  }, [user])

  // The hero search is the single search entry point. Results live on Explore.
  function search(value) {
    navigate(value ? `/explore?q=${encodeURIComponent(value)}` : '/explore')
  }

  const quickGigs = useMemo(
    () => jobs.filter(job => job.urgent || ['one-day', 'weekend'].includes(job.gigType)).slice(0, 3),
    [jobs],
  )
  const recommended = useMemo(() => recommendGigs(jobs, profile), [jobs, profile])
  const latestGigs = useMemo(() => jobs.filter(job => !quickGigs.includes(job)).slice(0, 6), [jobs, quickGigs])
  const latestServices = useMemo(() => skills.slice(0, 6), [skills])

  return (
    <div className="gs-site">
      <main>
        <div className="gs-container">
          <Hero onSearch={search} />

          <section className="mk-section" aria-labelledby="home-categories">
            <div className="mk-section-head">
              <h2 id="home-categories" className="mk-h2">Browse by category</h2>
            </div>

            <div className="mk-category-grid">
              {CATEGORIES.map(category => (
                <Link key={category} to={`/explore?category=${encodeURIComponent(category)}`} className="mk-category">
                  <span aria-hidden="true">{CATEGORY_ICONS[category]}</span>
                  <b>{category}</b>
                </Link>
              ))}
            </div>
          </section>

          {availableToday.length > 0 && (
            <section className="mk-section">
              <div className="mk-section-head">
                <div>
                  <h2 className="mk-h2">⚡ Available today</h2>
                  <p className="mk-muted">Trusted people near you who are free to work right now. This board refreshes itself every day.</p>
                </div>
                <Link className="mk-link-btn" to="/explore?tab=talent">See all →</Link>
              </div>
              <Slider label="Available today">
                {availableToday.map(person => <ProfileCard key={person.id} profile={person} />)}
              </Slider>
            </section>
          )}

          {featured.length > 0 && (
            <GigRow
              title="⭐ Featured opportunities"
              subtitle="Hand-picked by the Gigspot team."
              items={featured}
              link="/explore"
            />
          )}

          {user && profile === null && (
            <div className="mk-card mk-callout">
              <div>
                <h3>Get gigs recommended for you</h3>
                <p className="mk-muted">Add your district and skills and we will show the best matches near you.</p>
              </div>
              <Link className="mk-btn mk-btn-primary" to="/profile">Complete profile</Link>
            </div>
          )}

          {recommended.length > 0 && (
            <GigRow
              title="✨ Recommended for you"
              subtitle="Matched to your district and skills."
              items={recommended}
              link="/explore"
            />
          )}

          {quickGigs.length > 0 && (
            <GigRow
              title="⚡ Urgent & one-day gigs"
              subtitle="Work that needs doing now."
              items={quickGigs}
              link="/explore?urgent=1"
            />
          )}

          <GigRow
            highlight
            title="Latest gigs"
            subtitle="Fresh opportunities across Jammu & Kashmir."
            items={latestGigs}
            loading={jobsLoading}
            error={jobsError}
            onRetry={refresh}
            link="/explore"
            emptyText="No gigs yet — post the first one."
          />

          <GigRow
            highlight
            title="Local services"
            subtitle="People ready to be hired."
            items={latestServices}
            loading={skillsLoading}
            error={skillsError}
            onRetry={refresh}
            link="/explore?tab=services"
            emptyText="No services yet. Offer yours — it is free."
          />

          <section className="mk-section" aria-labelledby="home-how">
            <h2 id="home-how" className="mk-h2">How Gigspot works</h2>

            <div className="mk-how">
              <div className="mk-card">
                <h3>Looking for work?</h3>
                <ol>
                  <li><b>Create your profile</b> with skills, district and availability.</li>
                  <li><b>Discover gigs</b> by category, location and budget.</li>
                  <li><b>Apply free</b> with a short proposal and your price.</li>
                  <li><b>Chat, get selected</b> and get the work done.</li>
                </ol>
              </div>

              <div className="mk-card">
                <h3>Want to hire?</h3>
                <ol>
                  <li><b>Post a gig</b> with budget, date and location.</li>
                  <li><b>Receive applications</b> from people near you.</li>
                  <li><b>Review profiles</b>, shortlist and message them.</li>
                  <li><b>Hire</b> and complete the work.</li>
                </ol>
              </div>
            </div>
          </section>

          <section className="gs-join-banner">
            <div>
              <p className="gs-eyebrow">Free to join. Free to post. Free to apply.</p>
              <h2>Work. Hire. Grow<br />— right here at home.</h2>
              <p>One account lets you do both. Create your profile in minutes.</p>
            </div>

            <Link className="gs-button gs-button-spark" to={user ? '/profile' : '/signup'}>
              {user ? 'Complete my profile →' : 'Join Gigspot free →'}
            </Link>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  )
}

function GigRow({ title, subtitle, items, loading = false, error = '', onRetry, link, emptyText, highlight = false }) {
  return (
    <section className={`mk-section ${highlight ? 'mk-highlight' : ''}`}>
      <div className="mk-section-head">
        <div>
          <h2 className="mk-h2">{title}</h2>
          <p className="mk-muted">{subtitle}</p>
        </div>
        <Link className="mk-link-btn" to={link}>See all →</Link>
      </div>

      {error ? (
        <div className="mk-card mk-error-card" role="alert">
          <p>{error}</p>
          {onRetry && <button className="mk-btn" onClick={onRetry}>Try again</button>}
        </div>
      ) : loading ? (
        <p className="mk-muted">Loading…</p>
      ) : items.length === 0 ? (
        <div className="mk-empty"><p>{emptyText}</p></div>
      ) : (
        <Slider label={title}>
          {items.map(item => <JobCard key={item.id} job={item} />)}
        </Slider>
      )}
    </section>
  )
}