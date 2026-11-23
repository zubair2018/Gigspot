import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="gs-footer">
      <div className="gs-container gs-footer-grid">
        <div className="gs-footer-brand">
          <Link className="gs-logo" to="/">
            gigspot<span>.</span>
          </Link>

          <p>
            Find work. Hire talent. Grow together. A Kashmir-first marketplace
            for one-day gigs, freelance projects and local services.
          </p>
        </div>

        <div>
          <h3>Explore</h3>
          <Link to="/explore">Browse gigs</Link>
          <Link to="/explore?tab=services">Find services</Link>
          <Link to="/explore?tab=talent">Talent directory</Link>
          <Link to="/signup">Create an account</Link>
        </div>

        <div>
          <h3>Your workspace</h3>
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/profile">My profile</Link>
          <Link to="/messages">Messages</Link>
          <Link to="/saved">Saved listings</Link>
        </div>

        <div>
          <h3>Trust &amp; safety</h3>
          <Link to="/safety">Safety guidelines</Link>
          <Link to="/terms">Terms of use</Link>
          <Link to="/privacy">Privacy policy</Link>
        </div>
      </div>

      <div className="gs-container gs-footer-bottom">
        <span>© {new Date().getFullYear()} Gigspot</span>
        <span>Free to join. Free to post. Free to apply.</span>
      </div>
    </footer>
  )
}