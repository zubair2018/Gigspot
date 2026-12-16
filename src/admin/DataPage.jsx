import { useCallback, useEffect, useMemo, useState } from 'react'
import { downloadCSV, errText, useBusy } from './Ui'

// One reusable admin list: server-side paging (and one optional server filter), search and
// filters over what is loaded, CSV export and a detail drawer. Every admin list uses it,
// so they all behave the same way.
export default function DataPage({
  load,
  serverFilter,
  clientFilters = [],
  searchText,
  searchPlaceholder = 'Search…',
  columns,
  csv,
  renderDrawer,
  empty = 'Nothing here yet.',
  notify,
  pageSize = 50,
}) {
  const [status, setStatus] = useState(serverFilter?.initial || 'all')
  const [items, setItems] = useState([])
  const [cursor, setCursor] = useState(null)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [filters, setFilters] = useState({})
  const [open, setOpen] = useState(null)
  const [busy, run] = useBusy()

  const fetchPage = useCallback(async (reset = true) => {
    setLoading(true)
    try {
      const page = await load({ status, cursor: reset ? null : cursor, pageSize })
      setItems(current => (reset ? page.items : [...current, ...page.items]))
      setCursor(page.cursor)
      setHasMore(page.hasMore)
    } catch (e) {
      notify(errText(e), true)
    } finally {
      setLoading(false)
    }
  }, [load, status, cursor, pageSize, notify])

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { fetchPage(true) }, [status, load])

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase()
    return items.filter(item => {
      for (const filter of clientFilters) {
        const value = filters[filter.key]
        if (value && value !== 'all' && !filter.test(item, value)) return false
      }
      return !term || String(searchText(item) || '').toLowerCase().includes(term)
    })
  }, [items, q, filters, clientFilters, searchText])

  const ctx = {
    close: () => setOpen(null),
    notify,
    busy,
    run,
    reload: () => fetchPage(true),
    removeLocal: id => { setItems(current => current.filter(item => item.id !== id)); setOpen(null) },
    patchLocal: (id, patch) => {
      setItems(current => current.map(item => (item.id === id ? { ...item, ...patch } : item)))
      setOpen(current => (current && current.id === id ? { ...current, ...patch } : current))
    },
  }

  return (
    <>
      <div className="adm-toolbar">
        <input type="search" placeholder={searchPlaceholder} value={q} onChange={e => setQ(e.target.value)} aria-label="Search" />

        {serverFilter && (
          <select value={status} onChange={e => setStatus(e.target.value)} aria-label={serverFilter.label}>
            {serverFilter.options.map(option => (
              <option key={option} value={option}>{option === 'all' ? `All ${serverFilter.label.toLowerCase()}` : option.replace(/_/g, ' ')}</option>
            ))}
          </select>
        )}

        {clientFilters.map(filter => (
          <select key={filter.key} value={filters[filter.key] || 'all'} onChange={e => setFilters(current => ({ ...current, [filter.key]: e.target.value }))} aria-label={filter.label}>
            <option value="all">All {filter.label.toLowerCase()}</option>
            {filter.options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        ))}

        <button type="button" className="adm-btn" onClick={() => fetchPage(true)} aria-label="Refresh">↻</button>
        {csv && (
          <button type="button" className="adm-btn" onClick={() => downloadCSV(csv.filename, [csv.header, ...visible.map(csv.row)])}>
            Export CSV
          </button>
        )}
      </div>

      <p className="adm-muted-note" style={{ marginTop: -4 }}>
        Showing {visible.length} of {items.length} loaded{hasMore ? ' (more available)' : ''}.
      </p>

      <div className="adm-tablewrap">
        <table>
          <thead><tr>{columns.map(column => <th key={column.header}>{column.header}</th>)}</tr></thead>
          <tbody>
            {visible.map(item => (
              <tr key={item.id} onClick={() => setOpen(item)}>
                {columns.map(column => <td key={column.header}>{column.cell(item)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && visible.length === 0 && <p className="adm-empty">{empty}</p>}
        {loading && <p className="adm-empty">Loading…</p>}
      </div>

      {hasMore && !loading && (
        <p style={{ textAlign: 'center' }}><button type="button" className="adm-btn" onClick={() => fetchPage(false)}>Load more</button></p>
      )}

      {open && renderDrawer(open, ctx)}
    </>
  )
}