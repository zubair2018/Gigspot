import { useEffect, useState } from 'react'
import { buildCSV, compactNumber, pctChange, sparkPoints } from './analytics'

// ───────────── formatting ─────────────
export const toDate = value => (value?.toDate ? value.toDate() : value instanceof Date ? value : value ? new Date(value) : null)

export const fmtDate = value => {
  const d = toDate(value)
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
}

export const fmtDateTime = value => {
  const d = toDate(value)
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'
}

export const label = text => String(text || '').replace(/_/g, ' ')

export function errText(error) {
  if (error?.code === 'permission-denied') return 'Permission denied. Deploy the latest firestore.rules and confirm you are an admin.'
  if (error?.code === 'failed-precondition') return 'A Firestore index is missing. Run: firebase deploy --only firestore:indexes'
  return error?.message || 'Something went wrong.'
}

export function downloadCSV(filename, rows) {
  const url = URL.createObjectURL(new Blob([buildCSV(rows)], { type: 'text/csv;charset=utf-8' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: filename })
  link.click()
  URL.revokeObjectURL(url)
}

export function timeAgo(value) {
  const d = toDate(value)
  if (!d) return ''
  const seconds = Math.max(1, Math.floor((Date.now() - d.getTime()) / 1000))
  if (seconds < 60) return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} h ago`
  if (seconds < 604800) return `${Math.floor(seconds / 86400)} d ago`
  return fmtDate(d)
}

// ───────────── small building blocks ─────────────
export function Pill({ value, text }) {
  return <span className={`adm-pill ${value}`}>{text || label(value) || '—'}</span>
}

export function useBusy() {
  const [busy, setBusy] = useState(false)
  const run = async fn => {
    setBusy(true)
    try { return await fn() } finally { setBusy(false) }
  }
  return [busy, run]
}

export function Drawer({ onClose, children }) {
  useEffect(() => {
    const onKey = event => event.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="adm-drawer-bg" onMouseDown={event => event.target === event.currentTarget && onClose()}>
      <aside className="adm-drawer" role="dialog" aria-modal="true">
        <div><button type="button" className="adm-btn sm" onClick={onClose}>✕ Close</button></div>
        {children}
      </aside>
    </div>
  )
}

// Key / value rows used in every detail drawer.
export function Details({ rows }) {
  return (
    <dl className="adm-kv">
      {rows.filter(Boolean).map(([key, value]) => (
        <div className="adm-kv-row" key={key}>
          <dt>{key}</dt>
          <dd>{value === undefined || value === null || value === '' ? '—' : value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Stars({ value = 0 }) {
  return <span className="adm-stars" aria-label={`${value} out of 5`}>{'★'.repeat(value)}<i>{'★'.repeat(5 - value)}</i></span>
}

// ───────────── charts (plain SVG, no library) ─────────────
export function Sparkline({ values, color = 'var(--a)', width = 120, height = 34 }) {
  if (!values?.length) return null
  const points = sparkPoints(values, width, height)
  const last = points.split(' ').at(-1)?.split(',')

  return (
    <svg className="adm-spark" viewBox={`0 0 ${width} ${height}`} width="100%" height={height} preserveAspectRatio="none" aria-hidden="true">
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      {last && <circle cx={last[0]} cy={last[1]} r="2.6" fill={color} />}
    </svg>
  )
}

export function Delta({ current, previous }) {
  const change = pctChange(current, previous)
  if (change === null) return <span className="adm-delta flat">new</span>
  if (change === 0) return <span className="adm-delta flat">no change</span>
  return <span className={`adm-delta ${change > 0 ? 'up' : 'down'}`}>{change > 0 ? '▲' : '▼'} {Math.abs(change)}%</span>
}

// A headline number with growth and a small trend line.
export function Kpi({ title, value, today, week, previousWeek, series, hint, onClick }) {
  return (
    <div className={`adm-card adm-kpi ${onClick ? 'clickable' : ''}`} onClick={onClick}>
      <small>{title}</small>
      <b>{compactNumber(value)}</b>
      <div className="adm-kpi-meta">
        {today !== undefined && <span><strong>+{today}</strong> today</span>}
        {week !== undefined && <span><strong>+{week}</strong> this week <Delta current={week} previous={previousWeek} /></span>}
        {hint && <span>{hint}</span>}
      </div>
      {series && <Sparkline values={series} />}
    </div>
  )
}

export function BarRow({ name, value, max, color, suffix = '' }) {
  return (
    <div className="adm-bar">
      <span title={name}>{name}</span>
      <i><u style={{ width: `${max ? Math.max((value / max) * 100, value ? 3 : 0) : 0}%`, background: color }} /></i>
      <span>{value}{suffix}</span>
    </div>
  )
}

// Several daily series on one chart, with a legend.
export function TrendChart({ labels, series, height = 190 }) {
  const width = 640
  const padL = 30
  const padB = 22
  const padT = 10
  const plotW = width - padL - 8
  const plotH = height - padB - padT
  const max = Math.max(1, ...series.flatMap(item => item.values))
  const stepX = labels.length > 1 ? plotW / (labels.length - 1) : 0
  const x = index => padL + index * stepX
  const y = value => padT + plotH - (value / max) * plotH
  const ticks = [0, Math.ceil(max / 2), max]

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label="Daily activity chart">
        {ticks.map(tick => (
          <g key={tick}>
            <line x1={padL} x2={width - 8} y1={y(tick)} y2={y(tick)} stroke="var(--line)" strokeDasharray="3 4" />
            <text x={padL - 6} y={y(tick) + 4} fontSize="10" textAnchor="end" fill="var(--muted)">{tick}</text>
          </g>
        ))}

        {series.map(item => (
          <g key={item.name}>
            <polyline
              points={item.values.map((value, index) => `${x(index).toFixed(1)},${y(value).toFixed(1)}`).join(' ')}
              fill="none"
              stroke={item.color}
              strokeWidth="2.2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {item.values.map((value, index) => (
              <circle key={index} cx={x(index)} cy={y(value)} r="3" fill={item.color}>
                <title>{`${item.name} · ${labels[index]}: ${value}`}</title>
              </circle>
            ))}
          </g>
        ))}

        {labels.map((text, index) => (
          (index === 0 || index === labels.length - 1 || index % Math.ceil(labels.length / 6) === 0) && (
            <text key={text} x={x(index)} y={height - 6} fontSize="10" textAnchor="middle" fill="var(--muted)">{text}</text>
          )
        ))}
      </svg>

      <div className="adm-legend">
        {series.map(item => <span key={item.name}><i style={{ background: item.color }} />{item.name}</span>)}
      </div>
    </div>
  )
}