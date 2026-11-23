import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  deleteNotification,
  markAllNotificationsRead,
  markNotificationRead,
  subscribeNotifications,
} from '../firebase/trust'
import { timeAgo } from '../shared/format'

export default function Notifications() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => subscribeNotifications(
    user.uid,
    setItems,
    () => { setItems([]); setError('Could not load notifications.') },
  ), [user.uid])

  async function open(item) {
    if (!item.read) await markNotificationRead(item.id).catch(() => {})
    navigate(item.link || '/dashboard')
  }

  const unread = (items || []).filter(item => !item.read).length

  return (
    <div className="mk-page">
      <div className="mk-container mk-narrow">
        <Link to="/dashboard" className="mk-link-btn">← Dashboard</Link>
        <div className="mk-section-head">
          <h1 className="mk-title">Notifications</h1>
          <button className="mk-btn mk-btn-sm" disabled={!unread} onClick={() => markAllNotificationsRead(items)}>
            Mark all read
          </button>
        </div>

        {error && <p className="mk-error" role="alert">{error}</p>}
        {items === null && <p className="mk-muted">Loading…</p>}

        {items?.length === 0 && !error && (
          <div className="mk-empty">
            <h3>You are all caught up</h3>
            <p>New applicants, replies and invitations show up here.</p>
          </div>
        )}

        <ul className="mk-notices">
          {(items || []).map(item => (
            <li key={item.id} className={item.read ? '' : 'unread'}>
              <button type="button" className="mk-notice-main" onClick={() => open(item)}>
                <b>{item.title}</b>
                {item.body && <span>{item.body}</span>}
                <small>{timeAgo(item.createdAt)}</small>
              </button>
              <button type="button" className="mk-link-btn" aria-label="Dismiss" onClick={() => deleteNotification(item.id)}>✕</button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}