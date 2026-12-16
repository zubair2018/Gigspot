import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ReportButton from '../components/ReportButton'
import { useAuth } from '../context/AuthContext'
import { markChatRead, sendMessage, subscribeChat, subscribeMessages } from '../firebase/db'
import { blockUser, getBlockedIds, unblockUser } from '../firebase/trust'
import { isChatUnread, otherParticipant } from '../shared/chat'

const toDate = value => (value?.toDate ? value.toDate() : null)
const clock = value => toDate(value)?.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) || ''

function dayLabel(date) {
  if (!date) return ''
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (date.toDateString() === today.toDateString()) return 'Today'
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function Chat() {
  const { chatId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const bottomRef = useRef(null)
  const markedAt = useRef(0)

  const [chat, setChat] = useState(undefined) // undefined = loading, null = no access / missing
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [blocked, setBlocked] = useState(false)

  useEffect(() => {
    const stopChat = subscribeChat(chatId, setChat, () => setChat(null))
    const stopMessages = subscribeMessages(chatId, setMessages, setError)
    return () => {
      stopChat()
      stopMessages()
    }
  }, [chatId])

  const other = otherParticipant(chat, user.uid)

  // Opening (or staying in) a conversation clears its unread badge.
  useEffect(() => {
    if (!chat || !isChatUnread(chat, user.uid)) return
    const stamp = chat.lastMessageAt?.toMillis?.() || 0
    if (markedAt.current === stamp) return // already tried for this message
    markedAt.current = stamp
    markChatRead(chatId, user.uid).catch(() => {})
  }, [chat, chatId, user.uid])

  useEffect(() => {
    if (!other.uid) return
    getBlockedIds(user.uid).then(ids => setBlocked(ids.includes(other.uid))).catch(() => {})
  }, [other.uid, user.uid])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length])

  // Group by day for date separators and find my last message for the "Seen" tick.
  const { rows, lastMineId } = useMemo(() => {
    const output = []
    let lastDay = ''
    let lastMine = ''

    messages.forEach(message => {
      const date = toDate(message.createdAt)
      const label = dayLabel(date)
      if (label && label !== lastDay) {
        output.push({ type: 'day', key: `day-${label}`, label })
        lastDay = label
      }
      output.push({ type: 'message', key: message.id, message })
      if (message.senderUid === user.uid) lastMine = message.id
    })

    return { rows: output, lastMineId: lastMine }
  }, [messages, user.uid])

  const otherReadAt = chat?.lastRead?.[other.uid]?.toMillis?.() || 0

  async function handleSend(event) {
    event.preventDefault()
    const clean = text.trim()
    if (!clean || sending) return

    setSending(true)
    setError('')

    try {
      await sendMessage(chatId, user.uid, clean)
      setText('')
    } catch (sendError) {
      console.error('Message send error:', sendError)
      setError(
        sendError?.code === 'permission-denied'
          ? 'This message could not be sent. Check that your email is verified, that you have not been blocked, and that you are not sending too fast.'
          : 'Unable to send your message. Please try again.',
      )
    } finally {
      setSending(false)
    }
  }

  async function toggleBlock() {
    try {
      if (blocked) {
        await unblockUser(user.uid, other.uid)
        setBlocked(false)
      } else if (window.confirm(`Block ${other.name}? They will not be able to message you.`)) {
        await blockUser(user.uid, other.uid)
        setBlocked(true)
      }
    } catch (blockError) {
      console.error('Block error:', blockError)
      setError('Could not update the block. Please try again.')
    }
  }

  if (chat === undefined) {
    return <div className="mk-page"><div className="mk-container mk-narrow"><p className="mk-muted">Loading conversation…</p></div></div>
  }

  if (chat === null) {
    return (
      <div className="mk-page">
        <div className="mk-container mk-narrow">
          <div className="mk-empty">
            <h3>Conversation not found</h3>
            <p>It may not exist, or you may not have access to it.</p>
            <Link className="mk-btn" to="/messages">Back to messages</Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mk-chat">
      <header className="mk-chat-head">
        <button type="button" className="mk-link-btn" onClick={() => navigate('/messages')} aria-label="Back to messages">←</button>
        <span className="mk-avatar" aria-hidden="true">{other.name[0]?.toUpperCase() || '?'}</span>

        <div className="mk-chat-who">
          <b>{other.name}</b>
          <small>{chat.entityType === 'profile' ? 'Direct message' : `re: ${chat.entityTitle}`}</small>
        </div>

        <div className="mk-row">
          <button type="button" className="mk-link-btn" onClick={toggleBlock}>{blocked ? 'Unblock' : '⛔ Block'}</button>
          <ReportButton targetType="user" targetId={other.uid} targetOwnerUid={other.uid} targetTitle={other.name} />
        </div>
      </header>

      {error && <p className="mk-error mk-chat-error" role="alert">{error}</p>}

      <main className="mk-chat-body" aria-live="polite">
        {rows.length === 0 && (
          <div className="mk-empty">
            <h3>Say hello 👋</h3>
            <p>Introduce yourself and say what you need. Never share OTPs, bank PINs or pay anyone to get work.</p>
          </div>
        )}

        {rows.map(row => {
          if (row.type === 'day') return <div key={row.key} className="mk-day"><span>{row.label}</span></div>

          const { message } = row
          const mine = message.senderUid === user.uid
          const seen = mine && message.id === lastMineId && otherReadAt >= (message.createdAt?.toMillis?.() || Infinity)

          return (
            <div key={row.key} className={`mk-msg ${mine ? 'mine' : 'theirs'}`}>
              <div className="mk-bubble">{message.text}</div>
              <small>{clock(message.createdAt)}{seen ? ' · Seen' : ''}</small>
            </div>
          )
        })}

        <div ref={bottomRef} />
      </main>

      {!user.emailVerified ? (
        <p className="mk-warning mk-chat-composer-note">
          Verify your email to send messages. <Link to={`/verify-email?returnTo=/chat/${chatId}`}>Verify now</Link>
        </p>
      ) : (
        <form className="mk-chat-composer" onSubmit={handleSend}>
          <input
            value={text}
            onChange={event => setText(event.target.value)}
            placeholder="Type a message…"
            maxLength={2000}
            aria-label="Message"
            autoComplete="off"
          />
          <button className="mk-btn mk-btn-primary" disabled={sending || !text.trim()}>
            {sending ? '…' : 'Send'}
          </button>
        </form>
      )}
    </div>
  )
}