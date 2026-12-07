import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useMessages } from '../context/MessagesContext'
import { chatPreview, isChatUnread, otherParticipant } from '../shared/chat'
import { timeAgo } from '../shared/format'

export default function Messages() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { chats, loading, error, unreadCount } = useMessages()

  return (
    <div className="mk-page">
      <div className="mk-container mk-narrow">
        <div className="mk-section-head">
          <h1 className="mk-title">Messages</h1>
          {unreadCount > 0 && <span className="mk-chip mk-chip-alert">{unreadCount} unread</span>}
        </div>

        <p className="mk-muted mk-small">
          Private conversations. Only you and the other person can read them.
        </p>

        {!user.emailVerified && (
          <p className="mk-warning">
            Verify your email to send messages. <Link to="/verify-email?returnTo=/messages">Verify now</Link>
          </p>
        )}

        {error && <p className="mk-error" role="alert">{error}</p>}
        {loading && chats.length === 0 && <p className="mk-muted">Loading conversations…</p>}

        {!loading && !error && chats.length === 0 && (
          <div className="mk-empty">
            <h3>No messages yet</h3>
            <p>Message a freelancer from their profile, or reply to a gig, and the conversation appears here.</p>
            <div className="mk-row" style={{ justifyContent: 'center' }}>
              <Link className="mk-btn mk-btn-primary" to="/explore">Find talent and gigs</Link>
            </div>
          </div>
        )}

        <ul className="mk-inbox">
          {chats.map(chat => {
            const other = otherParticipant(chat, user.uid)
            const unread = isChatUnread(chat, user.uid)

            return (
              <li key={chat.id}>
                <button
                  type="button"
                  className={`mk-inbox-item ${unread ? 'unread' : ''}`}
                  onClick={() => navigate(`/chat/${chat.id}`)}
                >
                  <span className="mk-avatar" aria-hidden="true">{other.name[0]?.toUpperCase() || '?'}</span>

                  <span className="mk-inbox-main">
                    <span className="mk-inbox-top">
                      <b>{other.name}</b>
                      <small>{timeAgo(chat.lastMessageAt)}</small>
                    </span>
                    <span className="mk-inbox-sub">{chat.entityTitle}</span>
                    <span className="mk-inbox-preview">{chatPreview(chat, user.uid)}</span>
                  </span>

                  {unread && <span className="mk-dot" aria-label="Unread" />}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}