import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getSiteSettings } from '../firebase/db'
import {
  banReportedUser,
  decideVerification,
  deleteListing,
  deleteUserProfile,
  editListingContent,
  getAdminPrefs,
  getAttentionCounts,
  getFullUserStats,
  listListings,
  listReports,
  listUsers,
  listVerificationRequests,
  moderateListings,
  resolveReport,
  revokeVerification,
  saveAdminPrefs,
  saveSiteSettings,
  saveUserNote,
  sendUserPasswordReset,
  setUserBanned,
  suspendReportedListing,
} from '../admin/adminService'
import AdminOverview from '../admin/AdminOverview'
import AdminTeam from '../admin/AdminTeam'
import QuickFind from '../admin/QuickFind'
import { ActivityView, ApplicationsView, InvitationsView, ProfilesView, ReviewsView } from '../admin/AdminLists'
import { Drawer, Pill, downloadCSV, errText, fmtDate, fmtDateTime, label, useBusy } from '../admin/Ui'
import { CATEGORIES, REPORT_REASONS } from '../shared/constants'
import { formatPay } from '../shared/format'
import '../admin/admin.css'

const NAV_GROUPS = [
  { title: 'Dashboard', items: [{ id: 'overview', label: 'Overview', icon: '◧' }] },
  {
    title: 'Moderation',
    items: [
      { id: 'services', label: 'Services', icon: '✦' },
      { id: 'jobs', label: 'Gigs', icon: '▤' },
      { id: 'reports', label: 'Reports', icon: '⚑' },
      { id: 'verification', label: 'Verification', icon: '✔' },
    ],
  },
  {
    title: 'People',
    items: [
      { id: 'users', label: 'Users', icon: '☺' },
      { id: 'profiles', label: 'Talent profiles', icon: '◉' },
    ],
  },
  {
    title: 'Marketplace',
    items: [
      { id: 'applications', label: 'Applications', icon: '✉' },
      { id: 'reviews', label: 'Reviews', icon: '★' },
      { id: 'invitations', label: 'Invitations', icon: '⚡' },
    ],
  },
  {
    title: 'System',
    items: [
      { id: 'activity', label: 'Activity log', icon: '≡' },
      { id: 'team', label: 'Team & launch', icon: '⚑' },
      { id: 'settings', label: 'Site settings', icon: '⚙' },
      { id: 'customize', label: 'Customize', icon: '◐' },
    ],
  },
]

const NAV = NAV_GROUPS.flatMap(group => group.items)

const DEFAULT_PREFS = {
  accent: '#0b6b4a',
  theme: 'light',
  density: 'comfortable',
  defaultTab: 'overview',
  pageSize: 25,
  widgets: { stats: true, signups: true, categories: true, queue: true, activity: true },
  checklist: {},
}

const ACCENTS = ['#0b6b4a', '#2563eb', '#7c3aed', '#db2777', '#ea580c', '#0891b2', '#334155']

// ───────────── root ─────────────
export default function Admin() {
  const { user, isAdmin, adminChecked, logout } = useAuth()
  const [prefs, setPrefs] = useState(DEFAULT_PREFS)
  const [tab, setTab] = useState(() => window.location.hash.slice(1) || null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [toasts, setToasts] = useState([])
  const [counts, setCounts] = useState({ services: 0, verification: 0, reports: 0 })

  const notify = useCallback((message, isError = false) => {
    const id = Math.random()
    setToasts(t => [...t, { id, message, isError }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), isError ? 6000 : 3000)
  }, [])

  // Red badges in the menu are available on every page, not only after opening the Overview.
  useEffect(() => {
    if (!isAdmin) return
    getAttentionCounts().then(setCounts).catch(() => {})
  }, [isAdmin])

  useEffect(() => {
    if (!isAdmin || !user) return
    getAdminPrefs(user.uid).then(saved => {
      const merged = { ...DEFAULT_PREFS, ...(saved || {}), widgets: { ...DEFAULT_PREFS.widgets, ...(saved?.widgets || {}) } }
      setPrefs(merged)
      setTab(current => current || merged.defaultTab)
    })
  }, [isAdmin, user])

  function go(id) {
    setTab(id)
    setMenuOpen(false)
    window.history.replaceState(null, '', `#${id}`)
  }

  async function updatePrefs(patch) {
    const next = { ...prefs, ...patch }
    setPrefs(next)
    try {
      await saveAdminPrefs(user.uid, next)
    } catch (error) {
      notify(errText(error), true)
    }
  }

  if (!adminChecked) return <div className="adm-gate"><p>Checking permissions…</p></div>

  if (!isAdmin) {
    return (
      <div className="adm-gate">
        <div className="adm-card">
          <h2 style={{ margin: 0 }}>Admin access required</h2>
          <p style={{ margin: 0 }}>
            You are signed in as <b>{user?.email}</b>, but this account is not an administrator.
          </p>
          <p style={{ margin: 0 }}>To grant access: open the Firebase Console → Firestore Database → create a collection
            <b> admins</b> with a document whose ID is exactly your UID:</p>
          <code>{user?.uid}</code>
          <p style={{ margin: 0 }}>Add any field (e.g. <i>role: "owner"</i>), then refresh this page.</p>
          <p style={{ margin: 0, padding: '10px 14px', borderLeft: '4px solid #b5ff47', background: 'rgba(181,255,71,.15)', fontStyle: 'italic' }}>
            “It works on my machine” is a great excuse, but “I made myself admin” is not a great security model. Nice try, though. 😉
          </p>
          <Link to="/">← Back to gigspot.in</Link>
        </div>
      </div>
    )
  }

  const active = tab || prefs.defaultTab
  const title = NAV.find(n => n.id === active)?.label || 'Overview'

  return (
    <div
      className="adm"
      data-theme={prefs.theme}
      data-density={prefs.density}
      style={{ '--a': prefs.accent }}
    >
      <aside className={`adm-side ${menuOpen ? 'open' : ''}`}>
        <div className="adm-brand">gigspot<span>.in</span></div>
        {NAV_GROUPS.map(group => (
          <div key={group.title}>
            <div className="adm-nav-group">{group.title}</div>
            {group.items.map(item => (
              <button
                key={item.id}
                type="button"
                className="adm-nav"
                aria-current={active === item.id ? 'page' : undefined}
                onClick={() => go(item.id)}
              >
                <span aria-hidden="true">{item.icon}</span>
                {item.label}
                {item.id === 'services' && counts.services > 0 && <span className="n">{counts.services}</span>}
                {item.id === 'verification' && counts.verification > 0 && <span className="n">{counts.verification}</span>}
                {item.id === 'reports' && counts.reports > 0 && <span className="n">{counts.reports}</span>}
              </button>
            ))}
          </div>
        ))}
        <div className="adm-side-foot">
          <span>{user.email}</span>
          <Link to="/">← View public site</Link>
          <button type="button" className="adm-btn sm" onClick={logout}>Sign out</button>
        </div>
      </aside>

      <main className="adm-main">
        <div className="adm-top">
          <button type="button" className="adm-btn adm-menu-btn" onClick={() => setMenuOpen(o => !o)}>☰</button>
          <h1>{title}</h1>
          <QuickFind notify={notify} />
          <span className="sp" />
        </div>

        {active === 'overview' && <AdminOverview prefs={prefs} go={go} onCounts={setCounts} user={user} />}
        {active === 'services' && <ListingsView key="skills" collectionName="skills" prefs={prefs} notify={notify} />}
        {active === 'jobs' && <ListingsView key="jobs" collectionName="jobs" prefs={prefs} notify={notify} />}
        {active === 'users' && <UsersView prefs={prefs} notify={notify} />}
        {active === 'verification' && <VerificationView notify={notify} />}
        {active === 'reports' && <ReportsView notify={notify} />}
        {active === 'profiles' && <ProfilesView prefs={prefs} notify={notify} />}
        {active === 'applications' && <ApplicationsView prefs={prefs} notify={notify} />}
        {active === 'reviews' && <ReviewsView prefs={prefs} notify={notify} />}
        {active === 'invitations' && <InvitationsView prefs={prefs} notify={notify} />}
        {active === 'activity' && <ActivityView prefs={prefs} notify={notify} />}
        {active === 'team' && <AdminTeam prefs={prefs} updatePrefs={updatePrefs} notify={notify} user={user} />}
        {active === 'settings' && <SettingsView notify={notify} />}
        {active === 'customize' && <CustomizeView prefs={prefs} updatePrefs={updatePrefs} />}
      </main>

      <div className="adm-toasts" aria-live="polite">
        {toasts.map(t => <div key={t.id} className={`adm-toast ${t.isError ? 'err' : ''}`}>{t.message}</div>)}
      </div>
    </div>
  )
}

// ───────────── listings (services + jobs) ─────────────
function ListingsView({ collectionName, prefs, notify }) {
  const isSkills = collectionName === 'skills'
  const statuses = isSkills
    ? ['all', 'pending_review', 'published', 'rejected', 'paused', 'suspended', 'deleted']
    : ['all', 'published', 'paused', 'closed', 'suspended', 'deleted']

  const [status, setStatus] = useState(isSkills ? 'pending_review' : 'all')
  const [category, setCategory] = useState('All')
  const [q, setQ] = useState('')
  const [items, setItems] = useState([])
  const [cursor, setCursor] = useState(null)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(new Set())
  const [open, setOpen] = useState(null)
  const [reason, setReason] = useState('')
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState({ title: '', description: '' })
  const [busy, run] = useBusy()

  const load = useCallback(async (reset = true) => {
    setLoading(true)
    try {
      const page = await listListings(collectionName, {
        status,
        cursor: reset ? null : cursor,
        pageSize: prefs.pageSize,
      })
      setItems(current => (reset ? page.items : [...current, ...page.items]))
      setCursor(page.cursor)
      setHasMore(page.hasMore)
      if (reset) setSelected(new Set())
    } catch (e) {
      notify(errText(e), true)
    } finally {
      setLoading(false)
    }
  }, [collectionName, status, cursor, prefs.pageSize, notify])

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(true) }, [status, collectionName, prefs.pageSize])

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase()
    return items.filter(item => {
      if (category !== 'All' && item.category !== category) return false
      if (!term) return true
      return [item.title, item.description, item.location, item.postedBy?.name, ...(item.tags || [])]
        .filter(Boolean).join(' ').toLowerCase().includes(term)
    })
  }, [items, q, category])

  const toggle = id => setSelected(current => {
    const next = new Set(current)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })

  async function act(action, listings) {
    try {
      await run(() => moderateListings(collectionName, listings, action, reason))
      notify(`${label(action)} · ${listings.length} item${listings.length > 1 ? 's' : ''}`)
      setReason('')
      setOpen(null)
      load(true)
    } catch (e) {
      notify(errText(e), true)
    }
  }

  async function remove(listing) {
    if (!window.confirm('Permanently delete this listing? This cannot be undone.')) return
    try {
      await run(() => deleteListing(collectionName, listing))
      notify('Listing deleted')
      setOpen(null)
      load(true)
    } catch (e) {
      notify(errText(e), true)
    }
  }

  async function saveEdit() {
    try {
      await run(() => editListingContent(collectionName, open, draft))
      notify('Wording updated (the change is in the activity log)')
      setOpen({ ...open, title: draft.title.trim(), description: draft.description.trim() })
      setEditing(false)
      load(true)
    } catch (e) {
      notify(errText(e), true)
    }
  }

  const chosen = items.filter(i => selected.has(i.id))

  return (
    <>
      <div className="adm-toolbar">
        <input type="search" placeholder="Search title, owner, location, tag…" value={q} onChange={e => setQ(e.target.value)} />
        <select value={status} onChange={e => setStatus(e.target.value)} aria-label="Status">
          {statuses.map(s => <option key={s} value={s}>{s === 'all' ? 'All statuses' : label(s)}</option>)}
        </select>
        <select value={category} onChange={e => setCategory(e.target.value)} aria-label="Category">
          <option>All</option>
          {CATEGORIES.map(c => <option key={c}>{c}</option>)}
        </select>
        <button type="button" className="adm-btn" onClick={() => load(true)}>↻</button>
        <button
          type="button"
          className="adm-btn"
          onClick={() => downloadCSV(`${collectionName}.csv`, [
            ['id', 'title', 'status', 'category', 'location', 'owner', 'min', 'max', 'views', 'created'],
            ...visible.map(i => [i.id, i.title, i.status, i.category, i.location, i.postedBy?.name, i.payMin, i.payMax, i.views || 0, fmtDate(i.createdAt)]),
          ])}
        >
          Export CSV
        </button>
      </div>

      <div className="adm-tablewrap">
        <table>
          <thead>
            <tr>
              <th style={{ width: 34 }}>
                <input
                  type="checkbox"
                  aria-label="Select all"
                  checked={visible.length > 0 && visible.every(i => selected.has(i.id))}
                  onChange={e => setSelected(e.target.checked ? new Set(visible.map(i => i.id)) : new Set())}
                />
              </th>
              <th>Listing</th><th>Owner</th><th>Status</th><th>Rate</th><th>Views</th><th>Created</th>
            </tr>
          </thead>
          <tbody>
            {visible.map(item => (
              <tr key={item.id} onClick={() => { setOpen(item); setReason(''); setEditing(false) }}>
                <td onClick={e => e.stopPropagation()}>
                  <input type="checkbox" checked={selected.has(item.id)} onChange={() => toggle(item.id)} aria-label={`Select ${item.title}`} />
                </td>
                <td><div className="t">{item.featured && '★ '}{item.title}</div><div className="s">{item.category} · {item.location}</div></td>
                <td>{item.postedBy?.name || '—'}</td>
                <td><Pill value={item.status} /></td>
                <td>{formatPay(item)}</td>
                <td>{item.views || 0}</td>
                <td>{fmtDate(item.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && visible.length === 0 && <p className="adm-empty">No listings match these filters.</p>}
        {loading && <p className="adm-empty">Loading…</p>}
      </div>

      {hasMore && !loading && (
        <p style={{ textAlign: 'center' }}><button type="button" className="adm-btn" onClick={() => load(false)}>Load more</button></p>
      )}

      {chosen.length > 0 && (
        <div className="adm-bulk">
          <b>{chosen.length} selected</b>
          <span className="sp" />
          {isSkills && <button type="button" className="adm-btn sm" disabled={busy} onClick={() => act('approve', chosen.filter(i => ['pending_review', 'rejected'].includes(i.status)))}>Approve</button>}
          <button type="button" className="adm-btn sm" disabled={busy} onClick={() => act('restore', chosen.filter(i => i.status === 'suspended'))}>Restore</button>
          <button
            type="button"
            className="adm-btn sm"
            disabled={busy}
            onClick={() => {
              const why = window.prompt('Reason for suspending the selected listings:')
              if (why?.trim()) { setReason(why); moderateListings(collectionName, chosen.filter(i => i.status !== 'suspended'), 'suspend', why).then(() => { notify('Suspended'); load(true) }).catch(e => notify(errText(e), true)) }
            }}
          >
            Suspend
          </button>
          <button type="button" className="adm-btn sm" onClick={() => setSelected(new Set())}>Clear</button>
        </div>
      )}

      {open && (
        <Drawer onClose={() => setOpen(null)}>
          <div><Pill value={open.status} /></div>
          <h2>{open.title}</h2>
          <dl className="adm-kv">
            <dt>Owner</dt><dd>{open.postedBy?.name} <small>({open.postedBy?.uid})</small></dd>
            <dt>Category</dt><dd>{open.category}</dd>
            <dt>Location</dt><dd>{open.location}{open.availability ? ` · ${open.availability}` : ''}</dd>
            <dt>Pay</dt><dd>{formatPay(open)}</dd>
            <dt>Tags</dt><dd>{(open.tags || []).join(', ') || '—'}</dd>
            <dt>Views</dt><dd>{open.views || 0}</dd>
            {!isSkills && (<><dt>Applicants</dt><dd>{open.applicantsCount || 0}</dd></>)}
            {!isSkills && open.gigType && (<><dt>Gig type</dt><dd>{label(open.gigType)}{open.urgent ? ' · urgent' : ''}</dd></>)}
            <dt>Featured</dt><dd>{open.featured ? 'Yes' : 'No'}</dd>
            <dt>Created</dt><dd>{fmtDateTime(open.createdAt)}</dd>
            <dt>Last updated</dt><dd>{fmtDateTime(open.updatedAt)}</dd>
            <dt>ID</dt><dd><small>{open.id}</small></dd>
            {open.rejectionReason && (<><dt>Rejected for</dt><dd>{open.rejectionReason}</dd></>)}
            {open.moderationReason && (<><dt>Suspended for</dt><dd>{open.moderationReason}</dd></>)}
          </dl>
          {editing ? (
            <div className="adm-grid">
              <label className="adm-field"><span>Title</span><input value={draft.title} maxLength={100} onChange={e => setDraft({ ...draft, title: e.target.value })} /></label>
              <label className="adm-field"><span>Description</span><textarea rows={6} value={draft.description} maxLength={3000} onChange={e => setDraft({ ...draft, description: e.target.value })} /></label>
              <div className="adm-actions">
                <button type="button" className="adm-btn primary" disabled={busy} onClick={saveEdit}>Save wording</button>
                <button type="button" className="adm-btn" onClick={() => setEditing(false)}>Cancel</button>
              </div>
            </div>
          ) : (
            <>
              <div className="adm-desc">{open.description}</div>
              <div><button type="button" className="adm-btn sm" onClick={() => { setDraft({ title: open.title, description: open.description }); setEditing(true) }}>✎ Edit wording (for example to remove a phone number)</button></div>
            </>
          )}
          {(open.portfolio || []).length > 0 && (
            <div className="adm-list">
              {open.portfolio.map(link => (
                <div key={link.url}><a href={link.url} target="_blank" rel="noopener noreferrer nofollow">{link.label}</a></div>
              ))}
            </div>
          )}
          <Link to={`/job/${open.id}`} target="_blank" rel="noopener noreferrer">Open public page ↗</Link>

          <label className="adm-field">
            <span>Reason (required to reject or suspend)</span>
            <textarea value={reason} onChange={e => setReason(e.target.value)} maxLength={500} placeholder="Shown to the owner for rejections" />
          </label>

          <div className="adm-actions">
            {isSkills && ['pending_review', 'rejected'].includes(open.status) && (
              <button type="button" className="adm-btn primary" disabled={busy} onClick={() => act('approve', [open])}>Approve</button>
            )}
            {isSkills && open.status === 'pending_review' && (
              <button type="button" className="adm-btn danger" disabled={busy || !reason.trim()} onClick={() => act('reject', [open])}>Reject</button>
            )}
            {open.status === 'suspended' ? (
              <button type="button" className="adm-btn" disabled={busy} onClick={() => act('restore', [open])}>Restore</button>
            ) : open.status !== 'deleted' && (
              <button type="button" className="adm-btn danger" disabled={busy || !reason.trim()} onClick={() => act('suspend', [open])}>Suspend</button>
            )}
            <button type="button" className="adm-btn" disabled={busy} onClick={() => act(open.featured ? 'unfeature' : 'feature', [open])}>
              {open.featured ? '★ Unfeature' : '☆ Feature'}
            </button>
            <button type="button" className="adm-btn danger" disabled={busy} onClick={() => remove(open)}>Delete forever</button>
          </div>
        </Drawer>
      )}
    </>
  )
}

// ───────────── users ─────────────
function UsersView({ prefs, notify }) {
  const [items, setItems] = useState([])
  const [cursor, setCursor] = useState(null)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [open, setOpen] = useState(null)
  const [stats, setStats] = useState(null)
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [busy, run] = useBusy()

  const load = useCallback(async (reset = true) => {
    setLoading(true)
    try {
      const page = await listUsers({ cursor: reset ? null : cursor, pageSize: Math.max(prefs.pageSize, 50) })
      setItems(current => (reset ? page.items : [...current, ...page.items]))
      setCursor(page.cursor)
      setHasMore(page.hasMore)
    } catch (e) {
      notify(errText(e), true)
    } finally {
      setLoading(false)
    }
  }, [cursor, prefs.pageSize, notify])

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(true) }, [])

  function openUser(user) {
    setOpen(user)
    setReason('')
    setNote(user.adminNote || '')
    setStats(null)
    getFullUserStats(user.id).then(setStats).catch(() => {})
  }

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase()
    return items.filter(u => {
      if (filter === 'banned' && !u.banned) return false
      if (filter === 'unverified' && u.emailVerified) return false
      if (!term) return true
      return `${u.name} ${u.email}`.toLowerCase().includes(term)
    })
  }, [items, q, filter])

  async function ban(user, banned) {
    try {
      await run(() => setUserBanned(user, banned, reason))
      notify(banned ? 'User banned' : 'User unbanned')
      setItems(current => current.map(u => (u.id === user.id ? { ...u, banned, bannedReason: banned ? reason : '' } : u)))
      setOpen(null)
    } catch (e) {
      notify(errText(e), true)
    }
  }

  return (
    <>
      <div className="adm-toolbar">
        <input type="search" placeholder="Search name or email…" value={q} onChange={e => setQ(e.target.value)} />
        <select value={filter} onChange={e => setFilter(e.target.value)} aria-label="Filter">
          <option value="all">All users</option>
          <option value="unverified">Email not verified</option>
          <option value="banned">Banned</option>
        </select>
        <button type="button" className="adm-btn" onClick={() => load(true)}>↻</button>
        <button
          type="button"
          className="adm-btn"
          onClick={() => downloadCSV('users.csv', [
            ['uid', 'name', 'email', 'provider', 'verified', 'banned', 'joined', 'last_login'],
            ...visible.map(u => [u.id, u.name, u.email, u.provider, !!u.emailVerified, !!u.banned, fmtDate(u.createdAt), fmtDate(u.lastLoginAt)]),
          ])}
        >
          Export CSV
        </button>
      </div>

      <div className="adm-tablewrap">
        <table>
          <thead><tr><th>User</th><th>Sign-in</th><th>Email</th><th>Status</th><th>Joined</th><th>Last login</th></tr></thead>
          <tbody>
            {visible.map(u => (
              <tr key={u.id} onClick={() => openUser(u)}>
                <td><div className="t">{u.name}</div><div className="s">{u.email}</div></td>
                <td>{u.provider === 'google.com' ? 'Google' : 'Email + password'}</td>
                <td><Pill value={u.emailVerified ? 'ok' : 'warn'} />{' '}<span className="s">{u.emailVerified ? 'verified' : 'unverified'}</span></td>
                <td>{u.banned ? <Pill value="banned" /> : <Pill value="published" />}</td>
                <td>{fmtDate(u.createdAt)}</td>
                <td>{fmtDate(u.lastLoginAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && visible.length === 0 && <p className="adm-empty">No users found. Users appear here after their next sign-in.</p>}
        {loading && <p className="adm-empty">Loading…</p>}
      </div>
      {hasMore && !loading && <p style={{ textAlign: 'center' }}><button type="button" className="adm-btn" onClick={() => load(false)}>Load more</button></p>}

      {open && (
        <Drawer onClose={() => setOpen(null)}>
          <div>{open.banned ? <Pill value="banned" /> : <Pill value="published" />}</div>
          <h2>{open.name}</h2>
          <dl className="adm-kv">
            <dt>Email</dt><dd>{open.email}</dd>
            <dt>UID</dt><dd><small>{open.id}</small></dd>
            <dt>Sign-in method</dt><dd>{open.provider === 'google.com' ? 'Google' : 'Email + password'}</dd>
            <dt>Email verified</dt><dd>{open.emailVerified ? 'Yes' : 'No'}</dd>
            <dt>Joined</dt><dd>{fmtDateTime(open.createdAt)}</dd>
            <dt>Last login</dt><dd>{fmtDateTime(open.lastLoginAt)}</dd>
            <dt>Gigs posted</dt><dd>{stats ? stats.jobs : '…'}</dd>
            <dt>Services posted</dt><dd>{stats ? stats.skills : '…'}</dd>
            <dt>Applications sent</dt><dd>{stats ? stats.applied : '…'}</dd>
            <dt>Applications received</dt><dd>{stats ? stats.received : '…'}</dd>
            <dt>Reviews received</dt><dd>{stats ? stats.reviewsReceived : '…'}</dd>
            <dt>Reports against</dt><dd>{stats ? (stats.reportsAgainst > 0 ? <b style={{ color: 'var(--danger)' }}>{stats.reportsAgainst}</b> : 0) : '…'}</dd>
            {open.bannedReason && (<><dt>Ban reason</dt><dd>{open.bannedReason}</dd></>)}
          </dl>

          <p className="adm-desc" style={{ margin: 0 }}>
            Passwords are stored by Firebase Authentication as salted hashes and cannot be viewed by anyone.
            If this user is locked out, send them a reset link.
          </p>

          <label className="adm-field">
            <span>Private admin note</span>
            <textarea value={note} onChange={e => setNote(e.target.value)} maxLength={1000} />
          </label>
          <div className="adm-actions">
            <button type="button" className="adm-btn sm" disabled={busy} onClick={() => run(() => saveUserNote(open, note)).then(() => notify('Note saved')).catch(e => notify(errText(e), true))}>Save note</button>
            <button type="button" className="adm-btn sm" disabled={busy || !open.email} onClick={() => run(() => sendUserPasswordReset(open.email)).then(() => notify('Reset email sent')).catch(e => notify(errText(e), true))}>Send password reset email</button>
          </div>

          <label className="adm-field">
            <span>Reason (required to ban)</span>
            <textarea value={reason} onChange={e => setReason(e.target.value)} maxLength={500} />
          </label>
          <div className="adm-actions">
            {open.banned
              ? <button type="button" className="adm-btn primary" disabled={busy} onClick={() => ban(open, false)}>Unban user</button>
              : <button type="button" className="adm-btn danger" disabled={busy || !reason.trim()} onClick={() => ban(open, true)}>Ban user</button>}
            <button
              type="button"
              className="adm-btn danger"
              disabled={busy}
              onClick={async () => {
                if (!window.confirm('Delete this profile document? The sign-in account itself stays in Firebase Authentication.')) return
                try {
                  await run(() => deleteUserProfile(open))
                  setItems(current => current.filter(u => u.id !== open.id))
                  setOpen(null)
                  notify('Profile deleted')
                } catch (e) { notify(errText(e), true) }
              }}
            >
              Delete profile
            </button>
          </div>
          <small style={{ color: 'var(--muted)' }}>A banned user can still sign in, but can no longer post, edit listings or send messages.</small>
        </Drawer>
      )}
    </>
  )
}


// ───────────── verification requests ─────────────
function VerificationView({ notify }) {
  const [status, setStatus] = useState('pending')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(null)
  const [note, setNote] = useState('')
  const [busy, run] = useBusy()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setItems(await listVerificationRequests(status))
    } catch (e) {
      notify(errText(e), true)
    } finally {
      setLoading(false)
    }
  }, [status, notify])

  useEffect(() => { load() }, [load])

  async function decide(profile, approve) {
    try {
      await run(() => decideVerification(profile, approve, note))
      notify(approve ? 'Profile verified' : 'Verification declined')
      setOpen(null)
      setNote('')
      load()
    } catch (e) {
      notify(errText(e), true)
    }
  }

  async function revoke(profile) {
    try {
      await run(() => revokeVerification(profile, note))
      notify('Verification removed')
      setOpen(null)
      setNote('')
      load()
    } catch (e) {
      notify(errText(e), true)
    }
  }

  return (
    <>
      <div className="adm-toolbar">
        <select value={status} onChange={e => setStatus(e.target.value)} aria-label="Status">
          <option value="pending">Waiting for review</option>
          <option value="verified">Verified</option>
          <option value="rejected">Declined</option>
        </select>
        <button type="button" className="adm-btn" onClick={load}>↻</button>
      </div>

      <div className="adm-tablewrap">
        <table>
          <thead><tr><th>Profile</th><th>Type</th><th>Location</th><th>Details they shared</th><th>Status</th></tr></thead>
          <tbody>
            {items.map(profile => (
              <tr key={profile.id} onClick={() => { setOpen(profile); setNote('') }}>
                <td>
                  <div className="t">{profile.profileType === 'business' && profile.businessName ? profile.businessName : profile.name}</div>
                  <div className="s">{profile.headline}</div>
                </td>
                <td>{profile.profileType === 'business' ? 'Business' : 'Freelancer'}</td>
                <td>{profile.district}{profile.town ? ` · ${profile.town}` : ''}</td>
                <td><div className="t">{profile.verificationNote || '—'}</div></td>
                <td><Pill value={profile.verificationStatus === 'verified' ? 'published' : profile.verificationStatus === 'rejected' ? 'rejected' : 'pending_review'} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && items.length === 0 && <p className="adm-empty">Nothing here.</p>}
        {loading && <p className="adm-empty">Loading…</p>}
      </div>

      {open && (
        <Drawer onClose={() => setOpen(null)}>
          <h2>{open.profileType === 'business' && open.businessName ? open.businessName : open.name}</h2>
          <dl className="adm-kv">
            <dt>Account holder</dt><dd>{open.name}</dd>
            <dt>Type</dt><dd>{open.profileType === 'business' ? 'Business' : 'Freelancer'}</dd>
            <dt>Location</dt><dd>{open.district}{open.town ? `, ${open.town}` : ''}</dd>
            <dt>Headline</dt><dd>{open.headline || '—'}</dd>
            <dt>Skills</dt><dd>{(open.skills || []).join(', ') || '—'}</dd>
            <dt>Shared details</dt><dd>{open.verificationNote || '—'}</dd>
          </dl>
          {open.bio && <div className="adm-desc">{open.bio}</div>}
          {(open.portfolio || []).length > 0 && (
            <div className="adm-list">
              {open.portfolio.map(link => (
                <div key={link.url}><a href={link.url} target="_blank" rel="noopener noreferrer nofollow">{link.label || link.url}</a></div>
              ))}
            </div>
          )}
          <Link to={`/u/${open.id}`} target="_blank" rel="noopener noreferrer">Open public profile ↗</Link>

          <label className="adm-field">
            <span>Reason (required to decline or remove)</span>
            <textarea value={note} onChange={e => setNote(e.target.value)} maxLength={300} />
          </label>

          <div className="adm-actions">
            {open.verificationStatus !== 'verified' && (
              <button type="button" className="adm-btn primary" disabled={busy} onClick={() => decide(open, true)}>✔ Approve</button>
            )}
            {open.verificationStatus === 'pending' && (
              <button type="button" className="adm-btn danger" disabled={busy || !note.trim()} onClick={() => decide(open, false)}>Decline</button>
            )}
            {open.verificationStatus === 'verified' && (
              <button type="button" className="adm-btn danger" disabled={busy || !note.trim()} onClick={() => revoke(open)}>Remove badge</button>
            )}
          </div>
        </Drawer>
      )}
    </>
  )
}

// ───────────── reports ─────────────
function ReportsView({ notify }) {
  const [status, setStatus] = useState('open')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(null)
  const [note, setNote] = useState('')
  const [busy, run] = useBusy()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setItems(await listReports(status))
    } catch (e) {
      notify(errText(e), true)
    } finally {
      setLoading(false)
    }
  }, [status, notify])

  useEffect(() => { load() }, [load])

  async function act(task, message) {
    try {
      await run(task)
      notify(message)
    } catch (e) {
      notify(errText(e), true)
    }
  }

  async function finish(resolution) {
    await act(() => resolveReport(open, resolution, note), `Report ${resolution}`)
    setOpen(null)
    setNote('')
    load()
  }

  const typeLabel = { gig: 'Gig', service: 'Service', user: 'Person' }

  return (
    <>
      <div className="adm-toolbar">
        <select value={status} onChange={e => setStatus(e.target.value)} aria-label="Status">
          <option value="open">Open</option>
          <option value="resolved">Resolved</option>
          <option value="all">All</option>
        </select>
        <button type="button" className="adm-btn" onClick={load}>↻</button>
      </div>

      <div className="adm-tablewrap">
        <table>
          <thead><tr><th>Reported</th><th>Type</th><th>Reason</th><th>When</th><th>Status</th></tr></thead>
          <tbody>
            {items.map(report => (
              <tr key={report.id} onClick={() => { setOpen(report); setNote('') }}>
                <td><div className="t">{report.targetTitle || report.targetId}</div></td>
                <td>{typeLabel[report.targetType] || report.targetType}</td>
                <td>{REPORT_REASONS[report.reason] || report.reason}</td>
                <td>{fmtDateTime(report.createdAt)}</td>
                <td><Pill value={report.status === 'open' ? 'pending_review' : 'published'} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && items.length === 0 && <p className="adm-empty">No reports. 🎉</p>}
        {loading && <p className="adm-empty">Loading…</p>}
      </div>

      {open && (
        <Drawer onClose={() => setOpen(null)}>
          <div><Pill value={open.status === 'open' ? 'pending_review' : 'published'} /></div>
          <h2>{open.targetTitle || open.targetId}</h2>
          <dl className="adm-kv">
            <dt>Type</dt><dd>{typeLabel[open.targetType]}</dd>
            <dt>Reason</dt><dd>{REPORT_REASONS[open.reason] || open.reason}</dd>
            <dt>Reporter</dt><dd><small>{open.reporterUid}</small></dd>
            <dt>Owner</dt><dd><small>{open.targetOwnerUid}</small></dd>
            <dt>Sent</dt><dd>{fmtDateTime(open.createdAt)}</dd>
            {open.resolution && (<><dt>Outcome</dt><dd>{open.resolution}</dd></>)}
          </dl>
          {open.details && <div className="adm-desc">{open.details}</div>}

          <div className="adm-actions">
            {open.targetType === 'user'
              ? <Link to={`/u/${open.targetId}`} target="_blank" rel="noopener noreferrer">Open profile ↗</Link>
              : <Link to={`/job/${open.targetId}`} target="_blank" rel="noopener noreferrer">Open listing ↗</Link>}
          </div>

          {open.status === 'open' && (
            <>
              <label className="adm-field">
                <span>Note / reason (required for suspend or ban)</span>
                <textarea value={note} onChange={e => setNote(e.target.value)} maxLength={300} />
              </label>

              <div className="adm-actions">
                {open.targetType !== 'user' && (
                  <button type="button" className="adm-btn danger" disabled={busy || !note.trim()} onClick={() => act(() => suspendReportedListing(open, note), 'Listing suspended')}>
                    Suspend listing
                  </button>
                )}
                <button type="button" className="adm-btn danger" disabled={busy || !note.trim()} onClick={() => act(() => banReportedUser(open, note), 'User banned')}>
                  Ban owner
                </button>
              </div>

              <div className="adm-actions">
                <button type="button" className="adm-btn primary" disabled={busy} onClick={() => finish('actioned')}>Mark resolved</button>
                <button type="button" className="adm-btn" disabled={busy} onClick={() => finish('dismissed')}>Dismiss</button>
              </div>
            </>
          )}
        </Drawer>
      )}
    </>
  )
}

// ───────────── site settings (applies to the public site) ─────────────
function SettingsView({ notify }) {
  const [s, setS] = useState(null)
  const [busy, run] = useBusy()

  useEffect(() => { getSiteSettings(true).then(setS) }, [])

  if (!s) return <p className="adm-empty">Loading settings…</p>

  const set = patch => setS(current => ({ ...current, ...patch }))

  async function save() {
    try {
      await run(() => saveSiteSettings({
        announcementEnabled: !!s.announcementEnabled,
        announcementText: (s.announcementText || '').slice(0, 240),
        announcementTone: s.announcementTone || 'info',
        autoApproveServices: !!s.autoApproveServices,
        verificationOpen: !!s.verificationOpen,
      }))
      await getSiteSettings(true)
      notify('Settings saved — live on the public site')
    } catch (e) {
      notify(errText(e), true)
    }
  }

  return (
    <div className="adm-grid" style={{ maxWidth: 680 }}>
      <div className="adm-card">
        <h3>Moderation</h3>
        <label className="adm-switch">
          <input type="checkbox" checked={!!s.autoApproveServices} onChange={e => set({ autoApproveServices: e.target.checked })} />
          <span><b>Auto-approve new services</b><small>Off: every new or edited service waits in the review queue. On: services go live immediately (you can still suspend them).</small></span>
        </label>
        <label className="adm-switch">
          <input type="checkbox" checked={!!s.verificationOpen} onChange={e => set({ verificationOpen: e.target.checked })} />
          <span><b>Accept verification requests</b><small>Off for now: verification is planned as a paid feature, so people see "coming soon" and cannot request it. Turn it on only when you are ready to review requests. Existing badges stay.</small></span>
        </label>
      </div>

      <div className="adm-card">
        <h3>Site-wide announcement banner</h3>
        <label className="adm-switch">
          <input type="checkbox" checked={!!s.announcementEnabled} onChange={e => set({ announcementEnabled: e.target.checked })} />
          <span><b>Show banner on every page</b></span>
        </label>
        <div className="adm-grid" style={{ marginTop: 10 }}>
          <label className="adm-field">
            <span>Message (max 240 characters)</span>
            <textarea value={s.announcementText || ''} maxLength={240} onChange={e => set({ announcementText: e.target.value })} />
          </label>
          <label className="adm-field">
            <span>Style</span>
            <select value={s.announcementTone || 'info'} onChange={e => set({ announcementTone: e.target.value })}>
              <option value="info">Info (blue)</option>
              <option value="success">Success (green)</option>
              <option value="warning">Warning (amber)</option>
              <option value="danger">Alert (red)</option>
            </select>
          </label>
        </div>
      </div>

      <div><button type="button" className="adm-btn primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save settings'}</button></div>
    </div>
  )
}

// ───────────── customize (per-admin, saved to Firestore) ─────────────
function CustomizeView({ prefs, updatePrefs }) {
  const widgetLabels = {
    stats: 'Key statistics',
    signups: 'New-user chart',
    categories: 'Listings by category',
    queue: 'Review queue',
    activity: 'Recent admin activity',
  }

  return (
    <div className="adm-grid" style={{ maxWidth: 680 }}>
      <div className="adm-card">
        <h3>Appearance</h3>
        <div className="adm-grid">
          <div className="adm-field">
            <span>Accent colour</span>
            <div className="adm-swatches">
              {ACCENTS.map(c => (
                <button key={c} type="button" aria-label={`Accent ${c}`} aria-pressed={prefs.accent === c} style={{ background: c }} onClick={() => updatePrefs({ accent: c })} />
              ))}
              <input type="color" value={prefs.accent} onChange={e => updatePrefs({ accent: e.target.value })} aria-label="Custom colour" />
            </div>
          </div>
          <label className="adm-field">
            <span>Theme</span>
            <select value={prefs.theme} onChange={e => updatePrefs({ theme: e.target.value })}>
              <option value="light">Light</option><option value="dark">Dark</option>
            </select>
          </label>
          <label className="adm-field">
            <span>Density</span>
            <select value={prefs.density} onChange={e => updatePrefs({ density: e.target.value })}>
              <option value="comfortable">Comfortable</option><option value="compact">Compact</option>
            </select>
          </label>
        </div>
      </div>

      <div className="adm-card">
        <h3>Workspace</h3>
        <div className="adm-grid">
          <label className="adm-field">
            <span>Open this page first</span>
            <select value={prefs.defaultTab} onChange={e => updatePrefs({ defaultTab: e.target.value })}>
              {NAV.filter(n => n.id !== 'customize').map(n => <option key={n.id} value={n.id}>{n.label}</option>)}
            </select>
          </label>
          <label className="adm-field">
            <span>Rows per page</span>
            <select value={prefs.pageSize} onChange={e => updatePrefs({ pageSize: Number(e.target.value) })}>
              {[10, 25, 50].map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        </div>
      </div>

      <div className="adm-card">
        <h3>Overview widgets</h3>
        {Object.entries(widgetLabels).map(([key, text]) => (
          <label className="adm-switch" key={key}>
            <input type="checkbox" checked={!!prefs.widgets[key]} onChange={e => updatePrefs({ widgets: { ...prefs.widgets, [key]: e.target.checked } })} />
            <span><b>{text}</b></span>
          </label>
        ))}
      </div>
      <small style={{ color: 'var(--muted)' }}>Your preferences are saved to your admin account and follow you across devices.</small>
    </div>
  )
}