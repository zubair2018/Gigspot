import { useCallback, useEffect, useState } from 'react'
import { getCollectionCounts, getTeam } from './adminService'
import { Details, errText, fmtDateTime } from './Ui'
import { ADMIN_PATH } from '../shared/adminPath'

// Your launch checklist lives here, so a one-person team never forgets a step. Ticks are saved
// to your admin account (adminPrefs) and follow you across devices.
const CHECKLIST = [
  ['rules', 'Firestore rules and indexes deployed (indexes show "Enabled")'],
  ['providers', 'Email/Password and Google sign-in turned on'],
  ['domains', 'Live website addresses added under Authorized domains'],
  ['template', 'Verification email template customised (sender gigspot.in)'],
  ['oauth', 'Google consent screen set to "In production"'],
  ['key', 'Old service-account key deleted'],
  ['apikey', 'Firebase API key restricted to your websites and APIs'],
  ['appcheck', 'App Check registered, checked, then enforced'],
  ['adminpath', 'VITE_ADMIN_PATH set to your own secret address in Vercel'],
  ['2sv', '2-Step Verification on the Google account you use as admin'],
  ['audit', 'npm audit reviewed and dependencies updated'],
  ['budget', 'Plan chosen: free limits understood, or Blaze with a budget alert'],
  ['emails', 'Support and grievance emails filled in (siteInfo.js)'],
  ['test', '3-account end-to-end test passed (signup to review, chat, report)'],
  ['seed', '20+ real profiles and gigs added so the site does not look empty'],
  ['phone', 'Tested on a real Android phone and an iPhone'],
]

export default function TeamView({ prefs, updatePrefs, notify, user }) {
  const [team, setTeam] = useState(null)
  const [counts, setCounts] = useState(null)
  const [loadingCounts, setLoadingCounts] = useState(false)

  useEffect(() => {
    getTeam().then(setTeam).catch(e => { setTeam([]); notify(errText(e), true) })
  }, [notify])

  const loadCounts = useCallback(async () => {
    setLoadingCounts(true)
    try {
      setCounts(await getCollectionCounts())
    } catch (e) {
      notify(errText(e), true)
    } finally {
      setLoadingCounts(false)
    }
  }, [notify])

  const checks = prefs.checklist || {}
  const done = CHECKLIST.filter(([id]) => checks[id]).length
  const projectId = import.meta.env?.VITE_FIREBASE_PROJECT_ID || ''
  const fb = path => `https://console.firebase.google.com/project/${projectId}/${path}`

  return (
    <div className="adm-grid adm-2col">
      <div className="adm-card">
        <h3>Launch checklist · {done}/{CHECKLIST.length} done</h3>
        <div className="adm-funnel-row" style={{ gridTemplateColumns: '1fr', marginBottom: 8 }}>
          <i><u style={{ width: `${(done / CHECKLIST.length) * 100}%` }} /></i>
        </div>
        <div className="adm-checks">
          {CHECKLIST.map(([id, text]) => (
            <label className="adm-switch" key={id}>
              <input type="checkbox" checked={Boolean(checks[id])} onChange={event => updatePrefs({ checklist: { ...checks, [id]: event.target.checked } })} />
              <span style={{ textDecoration: checks[id] ? 'line-through' : 'none', opacity: checks[id] ? 0.6 : 1 }}>{text}</span>
            </label>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gap: 14, alignContent: 'start' }}>
        <div className="adm-card">
          <h3>Admin team</h3>
          {team === null && <p className="adm-empty">Loading…</p>}
          {team?.length === 0 && <p className="adm-empty">No admins found.</p>}
          <div className="adm-list">
            {(team || []).map(member => (
              <div key={member.id}>
                <div className="grow">
                  <b>{member.name || member.email || member.id}{member.id === user.uid && ' (you)'}</b>
                  <small>{member.email} · role: {member.role} · last login {fmtDateTime(member.lastLoginAt)}</small>
                </div>
              </div>
            ))}
          </div>
          <p className="adm-muted-note">To add or remove an admin, create or delete a document in the <b>admins</b> collection (document ID = their UID) in the Firebase Console. This cannot be done from the website, on purpose.</p>
        </div>

        <div className="adm-card">
          <h3>Shortcuts</h3>
          <div className="adm-links">
            {projectId && <a href={fb('overview')} target="_blank" rel="noopener noreferrer">Firebase</a>}
            {projectId && <a href={fb('firestore')} target="_blank" rel="noopener noreferrer">Database</a>}
            {projectId && <a href={fb('authentication/users')} target="_blank" rel="noopener noreferrer">Auth users</a>}
            {projectId && <a href={fb('appcheck')} target="_blank" rel="noopener noreferrer">App Check</a>}
            {projectId && <a href={fb('usage')} target="_blank" rel="noopener noreferrer">Usage</a>}
            {projectId && <a href={`https://console.cloud.google.com/apis/credentials?project=${projectId}`} target="_blank" rel="noopener noreferrer">API key</a>}
            <a href="https://vercel.com/dashboard" target="_blank" rel="noopener noreferrer">Vercel</a>
          </div>
        </div>

        <div className="adm-card">
          <h3>System</h3>
          <Details rows={[
            ['Admin address', <code key="a">{ADMIN_PATH}</code>],
            ['Firebase project', projectId],
            ['Website', window.location.origin],
            ['Build', import.meta.env?.MODE],
            ['Signed in as', user.email],
          ]} />
          <div className="adm-actions" style={{ marginTop: 10 }}>
            <button type="button" className="adm-btn" disabled={loadingCounts} onClick={loadCounts}>{loadingCounts ? 'Counting…' : 'Count documents'}</button>
          </div>
          {counts && (
            <Details rows={Object.entries(counts).map(([name, value]) => [name, value])} />
          )}
        </div>
      </div>
    </div>
  )
}