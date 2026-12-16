import { useCallback, useEffect, useMemo, useState } from 'react'
import { getDashboardData } from './adminAnalytics'
import { funnelSteps, greeting } from './analytics'
import { BarRow, Kpi, TrendChart, errText, fmtDateTime, timeAgo } from './Ui'

const COLORS = { users: '#2563eb', jobs: '#0b6b4a', skills: '#7c3aed', applications: '#ea580c' }

export default function AdminOverview({ prefs, go, onCounts, user }) {
  const [days, setDays] = useState(14)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await getDashboardData(days)
      setData(result)
      onCounts({
        services: result.totals.skillsPending,
        verification: result.totals.verificationPending,
        reports: result.totals.reportsOpen,
      })
    } catch (e) {
      setError(errText(e))
    } finally {
      setLoading(false)
    }
  }, [days, onCounts])

  useEffect(() => { load() }, [load])

  const funnel = useMemo(() => {
    if (!data) return []
    const t = data.totals
    return funnelSteps([
      { key: 'users', label: 'Users', value: t.users },
      { key: 'profiles', label: 'Profiles', value: t.profiles },
      { key: 'listed', label: 'Listed', value: t.listed },
      { key: 'apps', label: 'Applications', value: t.applications },
      { key: 'hired', label: 'Hired', value: t.accepted + t.completed },
      { key: 'done', label: 'Completed', value: t.completed },
      { key: 'reviews', label: 'Reviews', value: t.reviews },
    ])
  }, [data])

  if (error) return <div className="adm-card"><p>{error}</p><button className="adm-btn" onClick={load}>Retry</button></div>
  if (!data) return <p className="adm-empty">Loading dashboard…</p>

  const { totals: t, windows: w, previousWeek: pw, series, health } = data
  const widgets = prefs.widgets
  const labels = data.days.map(day => day.label)
  const maxDistrict = Math.max(1, ...data.districts.slice(0, 10).map(item => Math.max(item.gigs, item.talent)))
  const maxCategory = Math.max(1, ...data.categories.map(item => item.gigs + item.services))

  const attention = [
    { id: 'services', label: 'Services to review', count: t.skillsPending },
    { id: 'reports', label: 'Open reports', count: t.reportsOpen },
    { id: 'verification', label: 'Verification requests', count: t.verificationPending },
    { id: 'services', label: 'Suspended services', count: t.skillsSuspended },
    { id: 'jobs', label: 'Suspended gigs', count: t.jobsSuspended },
    { id: 'users', label: 'Banned users', count: t.banned },
  ].filter(item => item.count > 0)

  return (
    <>
      <div className="adm-hello">
        <div>
          <h2>{greeting()}{user?.displayName ? `, ${user.displayName.split(' ')[0]}` : ''} 👋</h2>
          <p>Updated {timeAgo(data.generatedAt)} · {fmtDateTime(data.generatedAt)}</p>
        </div>
        <div className="adm-actions">
          <div className="adm-range" role="group" aria-label="Chart range">
            {[14, 30].map(n => (
              <button key={n} type="button" aria-pressed={days === n} onClick={() => setDays(n)}>{n} days</button>
            ))}
          </div>
          <button type="button" className="adm-btn" disabled={loading} onClick={load}>{loading ? 'Refreshing…' : '↻ Refresh'}</button>
        </div>
      </div>

      {widgets.stats && (
        <div className="adm-attn" aria-label="Needs your attention">
          {attention.length === 0
            ? <span className="ok">✔ All clear. Nothing needs your attention.</span>
            : attention.map(item => (
              <button key={item.label} type="button" onClick={() => go(item.id)}>
                {item.label} <b>{item.count}</b>
              </button>
            ))}
        </div>
      )}

      {widgets.stats && (
        <div className="adm-grid adm-kpis">
          <Kpi title="Users" value={t.users} today={w.users.today} week={w.users.week} previousWeek={pw.users} series={series.users} onClick={() => go('users')} />
          <Kpi title="Gigs posted" value={t.jobs} today={w.jobs.today} week={w.jobs.week} previousWeek={pw.jobs} series={series.jobs} onClick={() => go('jobs')} />
          <Kpi title="Services posted" value={t.skills} today={w.skills.today} week={w.skills.week} previousWeek={pw.skills} series={series.skills} onClick={() => go('services')} />
          <Kpi title="Applications" value={t.applications} today={w.applications.today} week={w.applications.week} previousWeek={pw.applications} series={series.applications} onClick={() => go('applications')} />
          <Kpi title="Reviews" value={t.reviews} today={w.reviews.today} week={w.reviews.week} hint={`${t.completed} gigs completed`} onClick={() => go('reviews')} />
          <Kpi title="Available today" value={t.availableToday} hint={`${t.listed} people listed`} onClick={() => go('profiles')} />
        </div>
      )}

      <div className="adm-grid adm-2col">
        {widgets.signups && (
          <div className="adm-card">
            <h3>Daily activity · last {days} days</h3>
            <TrendChart
              labels={labels}
              series={[
                { name: 'New users', color: COLORS.users, values: series.users },
                { name: 'Gigs', color: COLORS.jobs, values: series.jobs },
                { name: 'Services', color: COLORS.skills, values: series.skills },
                { name: 'Applications', color: COLORS.applications, values: series.applications },
              ]}
            />
          </div>
        )}

        <div className="adm-card">
          <h3>Journey: from signup to a finished gig</h3>
          <div className="adm-funnel">
            {funnel.map(step => (
              <div className="adm-funnel-row" key={step.key}>
                <span>{step.label}</span>
                <i><u style={{ width: `${Math.max(step.ofTop, step.value ? 2 : 0)}%` }} /></i>
                <span><b>{step.value}</b> · {step.ofPrevious}%</span>
              </div>
            ))}
          </div>
          <p className="adm-muted-note">Percentages show how many people continue from the step before.</p>
        </div>
      </div>

      <div className="adm-grid adm-3col">
        {widgets.categories && (
          <div className="adm-card">
            <h3>Demand vs supply · top districts</h3>
            {data.districts.length === 0 && <p className="adm-empty">No data yet.</p>}
            {data.districts.slice(0, 10).map(item => (
              <div className="adm-pair" key={item.district}>
                <span title={item.district}>{item.district}</span>
                <div className="adm-pair-bars">
                  <i><u style={{ width: `${(item.gigs / maxDistrict) * 100}%`, background: COLORS.jobs }} /></i>
                  <i><u style={{ width: `${(item.talent / maxDistrict) * 100}%`, background: COLORS.users }} /></i>
                </div>
                <span>{item.gigs} gigs<br />{item.talent} talent</span>
              </div>
            ))}
            <div className="adm-legend">
              <span><i style={{ background: COLORS.jobs }} />Gigs (demand)</span>
              <span><i style={{ background: COLORS.users }} />Talent (supply)</span>
            </div>
          </div>
        )}

        {widgets.categories && (
          <div className="adm-card">
            <h3>Categories</h3>
            <div className="adm-bars">
              {data.categories.map(item => (
                <BarRow key={item.name} name={item.name} value={item.gigs + item.services} max={maxCategory} color="var(--a)" />
              ))}
            </div>
            <p className="adm-muted-note">Gigs and services together.</p>
          </div>
        )}

        <div className="adm-card">
          <h3>Marketplace health</h3>
          <div className="adm-health">
            <div><b>{health.applicantsPerGig}</b><small>applicants per gig</small></div>
            <div><b>{health.hireRate}%</b><small>applications that led to a hire</small></div>
            <div><b>{health.completionRate}%</b><small>hires marked complete</small></div>
            <div><b>{health.profileRate}%</b><small>users with a profile</small></div>
            <div><b>{health.listedRate}%</b><small>profiles in the directory</small></div>
            <div><b>{health.verifiedEmailRate}%</b><small>users with verified email</small></div>
            <div><b>{health.inviteAcceptRate}%</b><small>invitations accepted</small></div>
            <div><b>{t.google}</b><small>Google sign-ins ({t.users - t.google} email)</small></div>
          </div>
        </div>
      </div>

      <div className="adm-grid adm-2col">
        {widgets.queue && (
          <div className="adm-card">
            <h3>Review queue</h3>
            {data.pending.length === 0 ? <p className="adm-empty">Nothing waiting. 🎉</p> : (
              <div className="adm-list">
                {data.pending.map(item => (
                  <div key={item.id}>
                    <div className="grow"><b>{item.title}</b><small>{item.postedBy?.name} · {timeAgo(item.createdAt)}</small></div>
                    <button type="button" className="adm-btn sm" onClick={() => go('services')}>Review</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {widgets.activity && (
          <div className="adm-card">
            <h3>Live feed · every move on gigspot.in</h3>
            {data.feed.length === 0 ? <p className="adm-empty">Nothing has happened yet.</p> : (
              <div className="adm-feed">
                {data.feed.map(item => (
                  <button key={item.id} type="button" onClick={() => go(item.tab)}>
                    <span className="ico" aria-hidden="true">{item.icon}</span>
                    <span className="grow"><b>{item.title}</b><small>{item.subtitle}</small></span>
                    <time>{timeAgo(item.at)}</time>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  )
}