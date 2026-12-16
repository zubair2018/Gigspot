import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { moderateListings, quickFind, sendUserPasswordReset, setUserBanned } from './adminService'
import { Details, Drawer, Pill, errText, fmtDateTime, label, useBusy } from './Ui'

const ICON = { user: '☺', gig: '▤', service: '✦' }
const TYPE_LABEL = { user: 'User', gig: 'Gig', service: 'Service' }
const money = value => `₹${Number(value || 0).toLocaleString('en-IN')}`

// Top search box: find a person (email, name or UID) or a gig/service (title or ID) and act on it
// straight away. Press "/" anywhere to jump to it.
export default function QuickFind({ notify }) {
  const [text, setText] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [focused, setFocused] = useState(false)
  const [picked, setPicked] = useState(null)
  const input = useRef(null)

  useEffect(() => {
    const query = text.trim()
    if (query.length < 2) {
      setResults([])
      return undefined
    }

    let cancelled = false
    const timer = window.setTimeout(async () => {
      setLoading(true)
      try {
        const found = await quickFind(query)
        if (!cancelled) setResults(found)
      } catch (e) {
        if (!cancelled) notify(errText(e), true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }, 350)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [text, notify])

  useEffect(() => {
    const onKey = event => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')
      if (event.key === '/' && !typing) {
        event.preventDefault()
        input.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const showResults = focused && text.trim().length >= 2

  return (
    <>
      <div className="adm-search-wrap">
        <input
          ref={input}
          type="search"
          placeholder="Find a user, gig or service…   ( press / )"
          value={text}
          onChange={event => setText(event.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => window.setTimeout(() => setFocused(false), 180)}
          aria-label="Find a user, gig or service"
        />

        {showResults && (
          <div className="adm-results" role="listbox">
            {loading && <p className="adm-empty">Searching…</p>}
            {!loading && results.length === 0 && <p className="adm-empty">No match. Try an email, a name, a title or a full ID.</p>}
            {results.map(item => (
              <button key={`${item.type}-${item.id}`} type="button" className="adm-result" onMouseDown={event => event.preventDefault()} onClick={() => { setPicked(item); setFocused(false) }}>
                <span className="adm-tag">{ICON[item.type]} {TYPE_LABEL[item.type]}</span>
                <span className="grow">
                  <b>{item.type === 'user' ? item.name || item.email : item.title}</b>
                  <small>{item.type === 'user' ? item.email : `${item.postedBy?.name || ''} · ${label(item.status)}`}</small>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {picked && <Inspect item={picked} notify={notify} onChange={setPicked} onClose={() => setPicked(null)} />}
    </>
  )
}

function Inspect({ item, notify, onChange, onClose }) {
  const [busy, run] = useBusy()
  const isUser = item.type === 'user'
  const collectionName = item.type === 'service' ? 'skills' : 'jobs'

  async function act(task, message, patch) {
    try {
      await run(task)
      notify(message)
      onChange({ ...item, ...patch })
    } catch (e) {
      notify(errText(e), true)
    }
  }

  function ask(question) {
    const answer = window.prompt(question)
    return answer && answer.trim() ? answer.trim() : null
  }

  function copy(value) {
    navigator.clipboard?.writeText(value).then(() => notify('Copied')).catch(() => notify('Could not copy', true))
  }

  return (
    <Drawer onClose={onClose}>
      <div><span className="adm-tag">{ICON[item.type]} {TYPE_LABEL[item.type]}</span></div>
      <h2>{isUser ? item.name || item.email : item.title}</h2>

      {isUser ? (
        <>
          <Details rows={[
            ['Email', item.email],
            ['Sign-in', item.provider === 'google.com' ? 'Google' : 'Email + password'],
            ['Email verified', item.emailVerified ? 'Yes' : 'No'],
            ['Status', item.banned ? <Pill key="s" value="banned" text="banned" /> : <Pill key="s" value="published" text="active" />],
            ['Ban reason', item.bannedReason],
            ['Joined', fmtDateTime(item.createdAt)],
            ['Last login', fmtDateTime(item.lastLoginAt)],
            ['Admin note', item.adminNote],
            ['UID', <small key="u">{item.id}</small>],
          ]} />
          <div className="adm-actions">
            <Link to={`/u/${item.id}`} target="_blank" rel="noopener noreferrer">Public profile ↗</Link>
            <button type="button" className="adm-btn sm" onClick={() => copy(item.id)}>Copy UID</button>
            <button type="button" className="adm-btn sm" disabled={busy || !item.email} onClick={() => act(() => sendUserPasswordReset(item.email), 'Password reset email sent', {})}>Send password reset</button>
            {item.banned
              ? <button type="button" className="adm-btn primary" disabled={busy} onClick={() => act(() => setUserBanned(item, false, ''), 'User unbanned', { banned: false, bannedReason: '' })}>Unban</button>
              : <button type="button" className="adm-btn danger" disabled={busy} onClick={() => { const why = ask('Reason for banning this user:'); if (why) act(() => setUserBanned(item, true, why), 'User banned', { banned: true, bannedReason: why }) }}>Ban user</button>}
          </div>
        </>
      ) : (
        <>
          <Details rows={[
            ['Status', <Pill key="s" value={item.status} />],
            ['Owner', item.postedBy?.name],
            ['Category', item.category],
            ['Location', item.district ? `${item.district}${item.town ? `, ${item.town}` : ''}` : item.location],
            ['Pay', item.budgetType === 'unpaid' ? 'Unpaid' : item.budgetType === 'negotiable' ? 'Negotiable' : `${money(item.payMin)} – ${money(item.payMax)} ${item.payType || ''}`],
            ['Views', item.views || 0],
            ['Applicants', item.type === 'gig' ? item.applicantsCount || 0 : undefined],
            ['Created', fmtDateTime(item.createdAt)],
            ['ID', <small key="i">{item.id}</small>],
          ]} />
          <div className="adm-desc">{item.description}</div>
          <div className="adm-actions">
            <Link to={`/job/${item.id}`} target="_blank" rel="noopener noreferrer">Open page ↗</Link>
            <button type="button" className="adm-btn sm" onClick={() => copy(item.id)}>Copy ID</button>
            {item.type === 'service' && ['pending_review', 'rejected'].includes(item.status) && (
              <button type="button" className="adm-btn primary" disabled={busy} onClick={() => act(() => moderateListings(collectionName, [item], 'approve', ''), 'Approved', { status: 'published' })}>Approve</button>
            )}
            {item.status === 'suspended'
              ? <button type="button" className="adm-btn" disabled={busy} onClick={() => act(() => moderateListings(collectionName, [item], 'restore', ''), 'Restored', { status: item.statusBeforeSuspension || 'published' })}>Restore</button>
              : <button type="button" className="adm-btn danger" disabled={busy} onClick={() => { const why = ask('Reason for suspending:'); if (why) act(() => moderateListings(collectionName, [item], 'suspend', why), 'Suspended', { status: 'suspended' }) }}>Suspend</button>}
          </div>
        </>
      )}
    </Drawer>
  )
}