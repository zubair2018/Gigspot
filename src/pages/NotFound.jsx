import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="mk-page">
      <div className="mk-container mk-narrow">
        <div className="mk-empty" style={{ padding: '56px 20px' }}>
          <p style={{ margin: 0, fontSize: 64, fontWeight: 800, color: 'var(--gs-dark, #073b2a)', lineHeight: 1 }}>404</p>
          <h1 className="mk-title" style={{ marginTop: 12 }}>This page took the day off</h1>
          <p>The page you are looking for does not exist, or it was moved. Let’s get you back to something useful.</p>
          <div className="mk-row" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link className="mk-btn mk-btn-primary" to="/">Go home</Link>
            <Link className="mk-btn" to="/explore">Explore gigs</Link>
            <Link className="mk-btn" to="/help">Help centre</Link>
          </div>
        </div>
      </div>
    </div>
  )
}