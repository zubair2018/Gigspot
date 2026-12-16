import { Link } from 'react-router-dom'
import DataPage from './DataPage'
import {
  decideVerification, deleteReview, listApplications, listAudit, listInvitations,
  listProfiles, listReviews, revokeVerification, setProfileListed,
} from './adminService'
import { actionGroup } from './analytics'
import { Details, Drawer, Pill, Stars, errText, fmtDate, fmtDateTime, label, timeAgo } from './Ui'
import { isAvailableToday } from '../shared/chat'

const money = value => `₹${Number(value || 0).toLocaleString('en-IN')}`

// ───────────── applications ─────────────
const APPLICATION_STATUSES = ['all', 'pending', 'shortlisted', 'accepted', 'completed', 'rejected', 'withdrawn']
const STATUS_TONE = { pending: 'pending_review', shortlisted: 'pending_review', accepted: 'published', completed: 'published', rejected: 'rejected', withdrawn: 'suspended' }

export function ApplicationsView({ notify, prefs }) {
  return (
    <DataPage
      notify={notify}
      pageSize={prefs.pageSize}
      load={listApplications}
      serverFilter={{ label: 'Statuses', options: APPLICATION_STATUSES, initial: 'all' }}
      searchText={a => `${a.applicantName} ${a.gigTitle} ${a.proposal}`}
      searchPlaceholder="Search applicant, gig or proposal…"
      empty="No applications yet."
      columns={[
        { header: 'Applicant', cell: a => <><div className="t">{a.applicantName}</div><div className="s">{a.applicantHeadline}</div></> },
        { header: 'Gig', cell: a => <div className="t">{a.gigTitle}</div> },
        { header: 'Asks', cell: a => money(a.expectedPrice) },
        { header: 'Status', cell: a => <Pill value={STATUS_TONE[a.status] || a.status} text={label(a.status)} /> },
        { header: 'Applied', cell: a => fmtDate(a.createdAt) },
      ]}
      csv={{
        filename: 'applications.csv',
        header: ['id', 'applicant', 'gig', 'gigId', 'price', 'status', 'applied', 'updated'],
        row: a => [a.id, a.applicantName, a.gigTitle, a.gigId, a.expectedPrice, a.status, fmtDateTime(a.createdAt), fmtDateTime(a.updatedAt)],
      }}
      renderDrawer={(a, ctx) => (
        <Drawer onClose={ctx.close}>
          <div><Pill value={STATUS_TONE[a.status] || a.status} text={label(a.status)} /></div>
          <h2>{a.applicantName} → {a.gigTitle}</h2>
          <Details rows={[
            ['Asking price', money(a.expectedPrice)],
            ['Availability', a.availabilityNote],
            ['Applied', fmtDateTime(a.createdAt)],
            ['Last change', fmtDateTime(a.updatedAt)],
            ['Applicant UID', <small key="a">{a.applicantUid}</small>],
            ['Gig owner UID', <small key="o">{a.gigOwnerUid}</small>],
            ['Application ID', <small key="i">{a.id}</small>],
          ]} />
          <div className="adm-desc">{a.proposal}</div>
          <div className="adm-actions">
            <Link to={`/job/${a.gigId}`} target="_blank" rel="noopener noreferrer">Open gig ↗</Link>
            <Link to={`/u/${a.applicantUid}`} target="_blank" rel="noopener noreferrer">Applicant profile ↗</Link>
          </div>
          <small style={{ color: 'var(--muted)' }}>Read-only. Private chats are never shown to administrators.</small>
        </Drawer>
      )}
    />
  )
}

// ───────────── invitations ─────────────
export function InvitationsView({ notify, prefs }) {
  return (
    <DataPage
      notify={notify}
      pageSize={prefs.pageSize}
      load={listInvitations}
      serverFilter={{ label: 'Statuses', options: ['all', 'pending', 'accepted', 'declined'], initial: 'all' }}
      searchText={i => `${i.fromName} ${i.toName} ${i.title} ${i.message}`}
      searchPlaceholder="Search sender, receiver or message…"
      empty="No invitations yet."
      columns={[
        { header: 'From', cell: i => <div className="t">{i.fromName}</div> },
        { header: 'To', cell: i => <div className="t">{i.toName}</div> },
        { header: 'For', cell: i => <div className="t">{i.title}</div> },
        { header: 'Status', cell: i => <Pill value={i.status === 'accepted' ? 'published' : i.status === 'declined' ? 'rejected' : 'pending_review'} text={label(i.status)} /> },
        { header: 'Sent', cell: i => fmtDate(i.createdAt) },
      ]}
      csv={{
        filename: 'invitations.csv',
        header: ['id', 'from', 'to', 'for', 'status', 'sent'],
        row: i => [i.id, i.fromName, i.toName, i.title, i.status, fmtDateTime(i.createdAt)],
      }}
      renderDrawer={(i, ctx) => (
        <Drawer onClose={ctx.close}>
          <h2>{i.fromName} invited {i.toName}</h2>
          <Details rows={[
            ['For', i.title],
            ['Status', label(i.status)],
            ['Sent', fmtDateTime(i.createdAt)],
            ['Answered', i.status === 'pending' ? '—' : fmtDateTime(i.updatedAt)],
            ['From UID', <small key="f">{i.fromUid}</small>],
            ['To UID', <small key="t">{i.toUid}</small>],
          ]} />
          <div className="adm-desc">{i.message}</div>
        </Drawer>
      )}
    />
  )
}

// ───────────── talent profiles ─────────────
export function ProfilesView({ notify, prefs }) {
  return (
    <DataPage
      notify={notify}
      pageSize={prefs.pageSize}
      load={listProfiles}
      searchText={p => `${p.name} ${p.businessName} ${p.headline} ${p.district} ${p.town} ${(p.skills || []).join(' ')}`}
      searchPlaceholder="Search name, skill, district…"
      empty="No profiles yet."
      clientFilters={[
        { key: 'type', label: 'Types', options: [{ value: 'individual', label: 'Freelancers' }, { value: 'business', label: 'Businesses' }], test: (p, v) => (p.profileType || 'individual') === v },
        { key: 'listed', label: 'Visibility', options: [{ value: 'yes', label: 'In directory' }, { value: 'no', label: 'Hidden' }], test: (p, v) => (v === 'yes') === (p.listed !== false) },
        { key: 'verification', label: 'Verification', options: [{ value: 'verified', label: 'Verified' }, { value: 'pending', label: 'Pending' }, { value: 'none', label: 'Not verified' }, { value: 'rejected', label: 'Declined' }], test: (p, v) => (p.verificationStatus || 'none') === v },
        { key: 'today', label: 'Availability', options: [{ value: 'now', label: 'Available today' }], test: p => isAvailableToday(p) },
      ]}
      columns={[
        { header: 'Profile', cell: p => <><div className="t">{p.profileType === 'business' && p.businessName ? p.businessName : p.name}{isAvailableToday(p) && ' ⚡'}</div><div className="s">{p.headline}</div></> },
        { header: 'Type', cell: p => (p.profileType === 'business' ? 'Business' : 'Freelancer') },
        { header: 'Location', cell: p => `${p.district || '—'}${p.town ? ` · ${p.town}` : ''}` },
        { header: 'Skills', cell: p => (p.skills || []).length },
        { header: 'Directory', cell: p => <Pill value={p.listed === false ? 'suspended' : 'published'} text={p.listed === false ? 'hidden' : 'listed'} /> },
        { header: 'Verification', cell: p => <Pill value={p.verificationStatus === 'verified' ? 'published' : p.verificationStatus === 'rejected' ? 'rejected' : p.verificationStatus === 'pending' ? 'pending_review' : ''} text={label(p.verificationStatus || 'none')} /> },
        { header: 'Updated', cell: p => timeAgo(p.updatedAt) },
      ]}
      csv={{
        filename: 'profiles.csv',
        header: ['uid', 'name', 'business', 'type', 'district', 'town', 'skills', 'listed', 'verification', 'updated'],
        row: p => [p.id, p.name, p.businessName, p.profileType, p.district, p.town, (p.skills || []).join('; '), p.listed !== false, p.verificationStatus || 'none', fmtDateTime(p.updatedAt)],
      }}
      renderDrawer={(p, ctx) => <ProfileDrawer profile={p} ctx={ctx} />}
    />
  )
}

function ProfileDrawer({ profile: p, ctx }) {
  const verified = p.verificationStatus === 'verified'

  async function act(task, message, patch) {
    try {
      await ctx.run(task)
      ctx.notify(message)
      ctx.patchLocal(p.id, patch)
    } catch (e) {
      ctx.notify(errText(e), true)
    }
  }

  return (
    <Drawer onClose={ctx.close}>
      <h2>{p.profileType === 'business' && p.businessName ? p.businessName : p.name}{verified && ' ✔'}</h2>
      <Details rows={[
        ['Account holder', p.name],
        ['Type', p.profileType === 'business' ? 'Business' : 'Freelancer'],
        ['Headline', p.headline],
        ['Location', `${p.district || ''}${p.town ? `, ${p.town}` : ''}`],
        ['Skills', (p.skills || []).join(', ')],
        ['Work mode', p.workMode],
        ['Availability', isAvailableToday(p) ? 'Available today ⚡' : label(p.availabilityStatus)],
        ['Wants to', label(p.accountFocus)],
        ['In directory', p.listed === false ? 'No (hidden)' : 'Yes'],
        ['Verification', label(p.verificationStatus || 'none')],
        ['Details shared', p.verificationNote],
        ['Created', fmtDateTime(p.createdAt)],
        ['Updated', fmtDateTime(p.updatedAt)],
        ['UID', <small key="u">{p.id}</small>],
      ]} />
      {p.bio && <div className="adm-desc">{p.bio}</div>}
      {(p.portfolio || []).length > 0 && (
        <div className="adm-list">
          {p.portfolio.map(link => <div key={link.url}><a href={link.url} target="_blank" rel="noopener noreferrer nofollow">{link.label || link.url}</a></div>)}
        </div>
      )}
      <Link to={`/u/${p.id}`} target="_blank" rel="noopener noreferrer">Open public profile ↗</Link>

      <div className="adm-actions">
        {!verified && (
          <button type="button" className="adm-btn primary" disabled={ctx.busy} onClick={() => act(() => decideVerification(p, true), 'Verified badge granted', { verificationStatus: 'verified' })}>
            ✔ Grant Verified badge
          </button>
        )}
        {verified && (
          <button type="button" className="adm-btn danger" disabled={ctx.busy} onClick={() => {
            const why = window.prompt('Reason for removing the badge:')
            if (why?.trim()) act(() => revokeVerification(p, why), 'Badge removed', { verificationStatus: 'none' })
          }}>Remove badge</button>
        )}
        <button type="button" className="adm-btn" disabled={ctx.busy} onClick={() => {
          const hide = p.listed !== false
          const why = hide ? window.prompt('Reason for hiding this profile from the directory:') : ''
          if (hide && !why?.trim()) return
          act(() => setProfileListed(p, !hide, why || ''), hide ? 'Hidden from the directory' : 'Shown in the directory', { listed: !hide })
        }}>
          {p.listed === false ? 'Show in directory' : 'Hide from directory'}
        </button>
      </div>
    </Drawer>
  )
}

// ───────────── reviews ─────────────
export function ReviewsView({ notify, prefs }) {
  return (
    <DataPage
      notify={notify}
      pageSize={prefs.pageSize}
      load={listReviews}
      searchText={r => `${r.reviewerName} ${r.gigTitle} ${r.comment}`}
      searchPlaceholder="Search reviewer, gig or comment…"
      empty="No reviews yet."
      clientFilters={[
        { key: 'rating', label: 'Ratings', options: [5, 4, 3, 2, 1].map(n => ({ value: String(n), label: `${n} star${n > 1 ? 's' : ''}` })), test: (r, v) => String(r.rating) === v },
        { key: 'role', label: 'Roles', options: [{ value: 'client', label: 'Client reviewed worker' }, { value: 'freelancer', label: 'Worker reviewed client' }], test: (r, v) => r.reviewerRole === v },
      ]}
      columns={[
        { header: 'Rating', cell: r => <Stars value={r.rating} /> },
        { header: 'Reviewer', cell: r => <><div className="t">{r.reviewerName}</div><div className="s">{r.reviewerRole === 'client' ? 'as client' : 'as worker'}</div></> },
        { header: 'Gig', cell: r => <div className="t">{r.gigTitle}</div> },
        { header: 'Comment', cell: r => <div className="t">{r.comment || '—'}</div> },
        { header: 'When', cell: r => fmtDate(r.createdAt) },
      ]}
      csv={{
        filename: 'reviews.csv',
        header: ['id', 'rating', 'reviewer', 'role', 'reviewee_uid', 'gig', 'comment', 'created'],
        row: r => [r.id, r.rating, r.reviewerName, r.reviewerRole, r.revieweeUid, r.gigTitle, r.comment, fmtDateTime(r.createdAt)],
      }}
      renderDrawer={(r, ctx) => (
        <Drawer onClose={ctx.close}>
          <div><Stars value={r.rating} /></div>
          <h2>{r.reviewerName} on “{r.gigTitle}”</h2>
          <Details rows={[
            ['Role', r.reviewerRole === 'client' ? 'Client reviewing the worker' : 'Worker reviewing the client'],
            ['Posted', fmtDateTime(r.createdAt)],
            ['Reviewer UID', <small key="a">{r.reviewerUid}</small>],
            ['Reviewed person UID', <small key="b">{r.revieweeUid}</small>],
          ]} />
          <div className="adm-desc">{r.comment || 'No written comment.'}</div>
          <div className="adm-actions">
            <Link to={`/u/${r.revieweeUid}`} target="_blank" rel="noopener noreferrer">Reviewed profile ↗</Link>
            <button
              type="button"
              className="adm-btn danger"
              disabled={ctx.busy}
              onClick={async () => {
                const why = window.prompt('Why are you deleting this review? (kept in the activity log)')
                if (!why?.trim()) return
                try {
                  await ctx.run(() => deleteReview(r, why))
                  ctx.notify('Review deleted')
                  ctx.removeLocal(r.id)
                } catch (e) { ctx.notify(errText(e), true) }
              }}
            >
              Delete review
            </button>
          </div>
        </Drawer>
      )}
    />
  )
}

// ───────────── activity log (every admin action) ─────────────
const GROUPS = ['Listings', 'Users', 'Verification', 'Reports', 'Profiles & reviews', 'Settings', 'Other']

export function ActivityView({ notify, prefs }) {
  return (
    <DataPage
      notify={notify}
      pageSize={Math.max(prefs.pageSize, 50)}
      load={listAudit}
      searchText={a => `${a.action} ${a.listingTitle} ${a.targetEmail} ${a.reason} ${a.actorEmail}`}
      searchPlaceholder="Search action, target, reason or admin…"
      empty="No admin actions recorded yet."
      clientFilters={[{ key: 'group', label: 'Types', options: GROUPS.map(g => ({ value: g, label: g })), test: (a, v) => actionGroup(a.action) === v }]}
      columns={[
        { header: 'When', cell: a => fmtDateTime(a.createdAt) },
        { header: 'Action', cell: a => <><b>{label(a.action)}</b><div className="s">{actionGroup(a.action)}</div></> },
        { header: 'Target', cell: a => <div className="t">{a.listingTitle || a.targetEmail || a.listingId || '—'}</div> },
        { header: 'Reason', cell: a => <div className="t">{a.reason || '—'}</div> },
        { header: 'By', cell: a => a.actorEmail },
      ]}
      csv={{
        filename: 'activity-log.csv',
        header: ['when', 'action', 'target', 'target_uid', 'listing_id', 'reason', 'previous_status', 'by'],
        row: a => [fmtDateTime(a.createdAt), a.action, a.listingTitle || a.targetEmail, a.targetUid, a.listingId, a.reason, a.previousStatus, a.actorEmail],
      }}
      renderDrawer={(a, ctx) => (
        <Drawer onClose={ctx.close}>
          <h2>{label(a.action)}</h2>
          <Details rows={[
            ['When', fmtDateTime(a.createdAt)],
            ['Admin', a.actorEmail],
            ['Admin UID', <small key="u">{a.actorUid}</small>],
            ['Target', a.listingTitle || a.targetEmail],
            ['Target UID', a.targetUid && <small key="t">{a.targetUid}</small>],
            ['Listing ID', a.listingId && <small key="l">{a.listingId}</small>],
            ['Collection', a.collectionName],
            ['Previous status', a.previousStatus],
            ['Reason', a.reason],
            ['Log entry ID', <small key="e">{a.id}</small>],
          ]} />
          <small style={{ color: 'var(--muted)' }}>The activity log is permanent: entries cannot be edited or deleted.</small>
        </Drawer>
      )}
    />
  )
}