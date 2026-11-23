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
    <Link to="/notifications" className="mk-bell" aria-label={unread ? `${unread} unread notifications` : 'Notifications'}>
      <span aria-hidden="true">🔔</span>
      {unread > 0 && <b>{unread > 9 ? '9+' : unread}</b>}
    </Link>
  )
}