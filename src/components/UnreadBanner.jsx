import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useMessages } from '../context/MessagesContext'
import { ADMIN_PATH } from '../shared/adminPath'

// Anyone who opens the site with unread messages sees it straight away, on every page.
export default function UnreadBanner() {
  const { user } = useAuth()
  const { unreadCount } = useMessages()
  const { pathname } = useLocation()

  const hidden = !user || unreadCount === 0 || pathname.startsWith('/messages') || pathname.startsWith('/chat') || pathname.startsWith(ADMIN_PATH)
  if (hidden) return null

  return (
    <div className="mk-unread-banner" role="status">
      <span>💬 You have <b>{unreadCount}</b> unread conversation{unreadCount === 1 ? '' : 's'}.</span>
      <Link to="/messages">Open inbox →</Link>
    </div>
  )
}