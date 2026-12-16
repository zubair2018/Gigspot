import { NavLink } from 'react-router-dom'
import UnreadBadge from './UnreadBadge'

// Simple outline icons drawn as SVG (sharp on every phone, no extra downloads).
const ICONS = {
  home: (
    <>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
      <path d="M9.5 21v-6h5v6" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  message: <path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
}

const ITEMS = [
  { to: '/', label: 'Home', icon: 'home', end: true },
  { to: '/explore', label: 'Explore', icon: 'search' },
  { to: '/post', label: 'Post', icon: 'plus' },
  { to: '/messages', label: 'Messages', icon: 'message' },
  { to: '/profile', label: 'Profile', icon: 'user' },
]

// Mobile-only tab bar (hidden on desktop via CSS). The open tab is highlighted with a lime pill.
export default function BottomNav() {
  return (
    <nav className="mk-bottomnav" aria-label="Primary">
      {ITEMS.map(item => (
        <NavLink key={item.to} to={item.to} end={item.end} className={item.to === '/post' ? 'mk-post' : ''}>
          <span className="mk-ico-wrap">
            <span className="mk-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {ICONS[item.icon]}
              </svg>
            </span>
            {item.to === '/messages' && <UnreadBadge />}
          </span>
          <small>{item.label}</small>
        </NavLink>
      ))}
    </nav>
  )
}