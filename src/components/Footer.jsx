import { Link } from 'react-router-dom'
import { SITE } from '../shared/siteInfo'

// Simple outline icons (inline SVG, no extra downloads).
const SOCIALS = {
  instagram: {
    label: 'Instagram',
    icon: (
      <>
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </>
    ),
  },
  facebook: {
    label: 'Facebook',
    icon: <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />,
  },
  whatsapp: {
    label: 'WhatsApp',
    icon: (
      <>
        <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z" />
        <path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.4-2-1-.8.8a3.5 3.5 0 0 1-1.8-1.8l.8-.8-1-2z" />
      </>
    ),
  }
}

// Only real https links are ever rendered (nothing else can become a clickable link).
function socialHref(key, value) {
  const text = String(value || '').trim()
  if (!text) return null
  if (key === 'whatsapp' && /^\+?[0-9]{8,15}$/.test(text)) return `https://wa.me/${text.replace('+', '')}`
  return text.startsWith('https://') ? text : null
}

function SocialLinks() {
  const entries = Object.entries(SOCIALS).map(([key, item]) => ({
    key,
    ...item,
    href: socialHref(key, SITE.social?.[key]),
  }))

  const anySet = entries.some(item => item.href)
  // While developing, show the icons faded so you can see the design before adding links.
  const visible = anySet ? entries.filter(item => item.href) : import.meta.env.DEV ? entries : []

  if (!visible.length) return null

  return (
    <div className="gs-social" aria-label="Follow gigspot.in">
      {visible.map(item => {
        const svg = (
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {item.icon}
          </svg>
        )

        return item.href ? (
          <a key={item.key} href={item.href} target="_blank" rel="noopener noreferrer" aria-label={item.label} title={item.label}>
            {svg}
          </a>
        ) : (
          <span key={item.key} className="off" title={`Add your ${item.label} link in src/shared/siteInfo.js`}>
            {svg}
          </span>
        )
      })}
    </div>
  )
}

export default function Footer() {
  return (
    <footer className="gs-footer">
      <div className="gs-container gs-footer-grid">
        <div className="gs-footer-brand">
          <Link className="gs-logo" to="/">
            gigspot<span>.in</span>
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
          <Link to="/help">Help centre</Link>
          <Link to="/safety">Safety guidelines</Link>
          <Link to="/terms">Terms of use</Link>
          <Link to="/privacy">Privacy policy</Link>
        </div>
      </div>

      <div className="gs-container gs-footer-bottom">
        <span>© {new Date().getFullYear()} gigspot.in</span>
        <SocialLinks />
        <span>Free to join. Free to post. Free to apply.</span>
      </div>
    </footer>
  )
}