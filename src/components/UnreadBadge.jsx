import { useMessages } from '../context/MessagesContext'

// Small red number shown next to "Messages" in the menus.
export default function UnreadBadge() {
  const { unreadCount } = useMessages()
  if (!unreadCount) return null

  return (
    <b className="mk-count" aria-label={`${unreadCount} unread conversations`}>
      {unreadCount > 9 ? '9+' : unreadCount}
    </b>
  )
}