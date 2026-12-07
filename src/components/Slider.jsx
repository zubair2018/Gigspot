import { Children, useCallback, useEffect, useRef, useState } from 'react'

// A horizontal card slider: swipe on phones, arrow buttons (and keyboard arrows) on desktop.
export default function Slider({ children, label = 'Cards' }) {
  const trackRef = useRef(null)
  const [edge, setEdge] = useState({ start: true, end: true })

  const update = useCallback(() => {
    const track = trackRef.current
    if (!track) return
    const start = track.scrollLeft <= 4
    const end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4

    // Only change state when something really changed. Returning the same object makes React
    // skip the re-render, which is what stops an endless update loop.
    setEdge(previous => (previous.start === start && previous.end === end ? previous : { start, end }))
  }, [])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return undefined

    update()
    track.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)

    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update)
    observer?.observe(track)

    return () => {
      track.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      observer?.disconnect()
    }
  }, [update])

  // Cards load later: re-check whether there is anything to scroll to.
  useEffect(update)

  function slide(direction) {
    const track = trackRef.current
    track?.scrollBy({ left: direction * track.clientWidth * 0.85, behavior: 'smooth' })
  }

  return (
    <div className="mk-slider">
      {!edge.start && (
        <button type="button" className="mk-slider-btn prev" onClick={() => slide(-1)} aria-label="Scroll left">‹</button>
      )}

      <div className="mk-slider-track" ref={trackRef} tabIndex={0} role="region" aria-label={label}>
        {Children.map(children, child => <div className="mk-slide">{child}</div>)}
      </div>

      {!edge.end && (
        <button type="button" className="mk-slider-btn next" onClick={() => slide(1)} aria-label="Scroll right">›</button>
      )}
    </div>
  )
}