import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { subscribeNotifications } from '../firebase/trust'

export default function NotificationBell() {
  const { user } = useAuth()
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    if (!user) return undefined
    return subscribeNotifications(
      user.uid,
      items => setUnread(items.filter(item => !item.read).length),
      () => setUnread(0),
    )
  }, [user])

  if (!user) return null

  return (
    <Link to="/notifications" className="mk-bell" aria-label={unread ? `${unread} unread notifications` : "Notifications"} title="Notifications">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
      {unread > 0 && <b>{unread > 9 ? '9+' : unread}</b>}
    </Link>
  )
}