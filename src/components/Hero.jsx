import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

const SEARCH_EXAMPLES = [
  'Photographer in Srinagar',
  'Weekend event helper',
  'Social media manager',
  'Home tutor in Jammu',
]

export default function Hero({ onSearch, activeQuery = '' }) {
  const [query, setQuery] = useState(activeQuery)
  const [focused, setFocused] = useState(false)
  const [exampleIndex, setExampleIndex] = useState(0)

  // Keep the box in sync when the search is cleared or changed elsewhere (URL, Clear button).
  useEffect(() => {
    setQuery(activeQuery)
  }, [activeQuery])

  useEffect(() => {
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches

    if (focused || query || reducedMotion) return undefined

    const interval = window.setInterval(() => {
      setExampleIndex(current => (
        (current + 1) % SEARCH_EXAMPLES.length
      ))
    }, 2800)

    return () => window.clearInterval(interval)
  }, [focused, query])

  function handleSubmit(event) {
    event.preventDefault()
    onSearch(query.trim())
  }

  return (
    <section className="gs-hero">
      <div className="gs-hero-content">
        <p className="gs-eyebrow">Kashmir’s local opportunity marketplace</p>

        <h1>
          Find work. Hire talent.
          <br />
          <span>Grow together.</span>
        </h1>

        <p className="gs-hero-description">
          One-day gigs, weekend work, freelance projects and local services
          across Jammu &amp; Kashmir. Free to join, free to post, free to apply.
        </p>

        <form className="gs-hero-search" onSubmit={handleSubmit}>
          <label htmlFor="gigspot-search" className="gs-sr-only">
            Search gigs, services and talent
          </label>

          <input
            id="gigspot-search"
            type="search"
            value={query}
            onChange={event => setQuery(event.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={`Try “${SEARCH_EXAMPLES[exampleIndex]}”`}
            maxLength={100}
            autoComplete="off"
          />

          <button type="submit" aria-label="Search listings">
            Search <span aria-hidden="true">↗</span>
          </button>
        </form>

        <div className="gs-search-suggestions">
          <span>Popular:</span>

          {[
            ['Photographer', 'photographer'],
            ['Event helper', 'event'],
            ['Tutor', 'tutor'],
          ].map(([label, value]) => (
            <button
              type="button"
              key={value}
              onClick={() => onSearch(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="gs-hero-decoration" aria-hidden="true">
        <div className="gs-orbit gs-orbit-one" />
        <div className="gs-orbit gs-orbit-two" />
        <span>✦</span>
        <p>Your next gig<br />is one search away.</p>
      </div>

      <Link className="gs-hero-bottom-link" to="/signup?intent=freelancer">
        Have a skill to share? Join gigspot.in →
      </Link>
    </section>
  )
}