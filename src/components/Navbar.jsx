import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import NotificationBell from './NotificationBell'
import UnreadBadge from './UnreadBadge'
import { ADMIN_PATH } from '../shared/adminPath'

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth()

  const location = useLocation()
  const navigate = useNavigate()
  const containerRef = useRef(null)

  const [openMenu, setOpenMenu] = useState(null)
  const [error, setError] = useState('')
  const [signingOut, setSigningOut] = useState(false)

  useEffect(() => {
    setOpenMenu(null)
  }, [location.pathname, location.search])

  useEffect(() => {
    function handleOutsideClick(event) {
      if (!containerRef.current?.contains(event.target)) {
        setOpenMenu(null)
      }
    }

    function handleEscape(event) {
      if (event.key === 'Escape') {
        setOpenMenu(null)
      }
    }

    document.addEventListener('pointerdown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('pointerdown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  function toggleMenu(name) {
    setOpenMenu(current => (current === name ? null : name))
  }

  async function handleLogout() {
    setSigningOut(true)
    setError('')

    try {
      await logout()
      setOpenMenu(null)
      navigate('/')
    } catch {
      setError('Unable to sign out. Please try again.')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <header className="gs-header" ref={containerRef}>
      <div className="gs-container gs-navbar">
        <Link to="/" className="gs-logo" aria-label="gigspot.in home">
          gigspot<span>.in</span>
        </Link>

        <nav className="gs-desktop-nav" aria-label="Main navigation">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/explore">Explore</NavLink>

          {user ? (
            <>
              <Link className="gs-button gs-button-spark" to="/post">
                <span className="gs-cta-icon" aria-hidden="true">+</span>
                Post a Gig
              </Link>
              <NavLink to="/messages">Messages<UnreadBadge /></NavLink>
              <NotificationBell />

              <div className="gs-menu-container">
                <button
                  type="button"
                  className="gs-avatar"
                  onClick={() => toggleMenu('account')}
                  aria-label="Open profile menu"
                  aria-expanded={openMenu === 'account'}
                  aria-controls="gigspot-account-menu"
                >
                  {(user.displayName || user.email || 'G').charAt(0).toUpperCase()}
                </button>

                {openMenu === 'account' && (
                  <div className="gs-dropdown" id="gigspot-account-menu">
                    <div className="gs-account-summary">
                      <strong>{user.displayName || 'Gigspot member'}</strong>
                      <span>{user.email}</span>
                    </div>

                    <Link to="/profile">My profile</Link>
                    <Link to="/dashboard">Dashboard</Link>
                    <Link to="/notifications">Notifications</Link>
                    <Link to="/my-jobs">My gigs</Link>
                    <Link to="/my-skills">My services</Link>
                    <Link to="/saved">Saved listings</Link>
                    {isAdmin && <Link to={ADMIN_PATH}>Admin dashboard</Link>}

                    <button
                      type="button"
                      className="gs-dropdown-action"
                      onClick={handleLogout}
                      disabled={signingOut}
                    >
                      {signingOut ? 'Signing out…' : 'Sign out'}
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link className="gs-signin" to="/signin">Sign in</Link>
              <Link className="gs-button gs-button-spark" to="/signup">
                <span className="gs-cta-icon" aria-hidden="true">→</span>
                Join free
              </Link>
            </>
          )}
        </nav>

        <div className="gs-mobile-actions">
          <NotificationBell />
          <button
            type="button"
            className="gs-mobile-toggle"
            onClick={() => toggleMenu('mobile')}
            aria-label="Toggle navigation"
            aria-expanded={openMenu === 'mobile'}
            aria-controls="gigspot-mobile-menu"
          >
            <span className={`gs-burger ${openMenu === 'mobile' ? 'open' : ''}`} aria-hidden="true">
              <i /><i /><i />
            </span>
          </button>
        </div>
      </div>

      {openMenu === 'mobile' && (
        <nav
          className="gs-mobile-nav gs-container"
          id="gigspot-mobile-menu"
          aria-label="Mobile navigation"
        >
          {user ? (
            <>
              <Link to="/dashboard">Dashboard</Link>
              <Link to="/notifications">Notifications</Link>
              <Link to="/my-jobs">My gigs</Link>
              <Link to="/my-skills">My services</Link>
              <Link to="/saved">Saved listings</Link>
              {isAdmin && <Link to={ADMIN_PATH}>Admin dashboard</Link>}

              <button
                type="button"
                className="gs-nav-button"
                disabled={signingOut}
                onClick={handleLogout}
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/signin">Sign in</Link>
              <Link to="/signup">Join free</Link>
              <Link to="/explore?tab=talent">Talent directory</Link>
            </>
          )}
        </nav>
      )}

      {error && (
        <div className="gs-container">
          <p className="gs-alert" role="alert">{error}</p>
        </div>
      )}
    </header>
  )
}