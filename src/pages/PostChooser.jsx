import { Link } from 'react-router-dom'

export default function PostChooser() {
  return (
    <div className="mk-page">
      <div className="mk-container mk-narrow">
        <h1 className="mk-title">What would you like to post?</h1>
        <p className="mk-subtitle">One account does both. Posting is always free.</p>

        <div className="mk-choice-grid">
          <Link to="/post-job" className="mk-choice mk-choice-hire">
            <span className="mk-choice-icon" aria-hidden="true">🧑‍💼</span>
            <h2>I need someone</h2>
            <p>Post a gig — a photographer for tomorrow, a weekend helper, a freelance project. People apply to you.</p>
            <strong>Post a gig →</strong>
          </Link>

          <Link to="/post-skill" className="mk-choice mk-choice-work">
            <span className="mk-choice-icon" aria-hidden="true">🙋</span>
            <h2>I offer a service</h2>
            <p>Publish what you do so clients and businesses can find and contact you directly.</p>
            <strong>Offer a service →</strong>
          </Link>
        </div>
      </div>
    </div>
  )
}