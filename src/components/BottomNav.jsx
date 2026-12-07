import { NavLink } from 'react-router-dom'
import UnreadBadge from './UnreadBadge'

const ITEMS = [
  { to: '/', label: 'Home', icon: '⌂', end: true },
  { to: '/explore', label: 'Explore', icon: '⌕' },
  { to: '/post', label: 'Post', icon: '＋' },
  { to: '/messages', label: 'Messages', icon: '✉' },
  { to: '/profile', label: 'Profile', icon: '☺' },
]

// Mobile-only tab bar (hidden on desktop via CSS).
export default function BottomNav() {
  return (
    <nav className="mk-bottomnav" aria-label="Primary">
      {ITEMS.map(item => (
        <NavLink key={item.to} to={item.to} end={item.end} className={item.to === '/post' ? 'mk-post' : ''}>
          <span aria-hidden="true">{item.icon}</span>
          <small>{item.label}</small>
          {item.to === '/messages' && <UnreadBadge />}
        </NavLink>
      ))}
    </nav>
  )
}