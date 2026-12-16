import test from 'node:test'
import assert from 'node:assert/strict'
import {
  actionGroup, buildCSV, compactNumber, csvEscape, dayKey, funnelSteps, greeting,
  lastNDays, mergeFeed, pctChange, sparkPoints, sum,
} from '../src/admin/analytics.js'

test('lastNDays returns consecutive local days, oldest first', () => {
  const now = new Date(2026, 11, 8, 15, 30) // 8 Dec 2026, afternoon
  const days = lastNDays(3, now)
  assert.deepEqual(days.map(d => d.key), ['2026-12-06', '2026-12-07', '2026-12-08'])
  assert.equal(days[2].start.getHours(), 0)
  assert.equal(days[0].end.getTime(), days[1].start.getTime())
  assert.equal(dayKey(new Date(2026, 0, 5)), '2026-01-05')
})

test('growth percentage handles zero and negative changes', () => {
  assert.equal(pctChange(150, 100), 50)
  assert.equal(pctChange(50, 100), -50)
  assert.equal(pctChange(5, 0), null)
  assert.equal(sum([1, 2, '3', null]), 6)
})

test('numbers are compacted for dashboards', () => {
  assert.equal(compactNumber(950), '950')
  assert.equal(compactNumber(1200), '1.2k')
  assert.equal(compactNumber(25000), '25k')
  assert.equal(compactNumber(2_500_000), '2.5M')
})

test('sparkline points stay inside the box and cope with flat or empty data', () => {
  assert.equal(sparkPoints([]), '')
  const points = sparkPoints([0, 5, 10], 100, 30, 2).split(' ').map(p => p.split(',').map(Number))
  assert.equal(points.length, 3)
  for (const [x, y] of points) {
    assert.ok(x >= 2 && x <= 98)
    assert.ok(y >= 2 && y <= 28)
  }
  assert.ok(sparkPoints([0, 0, 0]).length > 0)
})

test('funnel shows the share of the previous step and of the top', () => {
  const steps = funnelSteps([
    { key: 'users', label: 'Users', value: 200 },
    { key: 'apps', label: 'Applications', value: 50 },
    { key: 'hired', label: 'Hired', value: 10 },
  ])
  assert.deepEqual(steps.map(s => s.ofPrevious), [100, 25, 20])
  assert.deepEqual(steps.map(s => s.ofTop), [100, 25, 5])
  assert.equal(funnelSteps([{ key: 'a', label: 'A', value: 0 }, { key: 'b', label: 'B', value: 0 }])[1].ofTop, 0)
})

test('the live feed is merged newest first and ignores broken items', () => {
  const feed = mergeFeed([
    [{ id: 1, at: new Date(2026, 0, 1) }, { id: 2, at: new Date(2026, 0, 3) }],
    [{ id: 3, at: new Date(2026, 0, 2) }, { id: 4, at: null }, null],
  ], 3)
  assert.deepEqual(feed.map(i => i.id), [2, 3, 1])
})

test('CSV export is quoted and cannot run spreadsheet formulas', () => {
  assert.equal(csvEscape('a "quote", b'), '"a ""quote"", b"')
  assert.equal(csvEscape('=HYPERLINK("x")'), '"\'=HYPERLINK(""x"")"')
  assert.equal(csvEscape(null), '""')
  assert.equal(buildCSV([['a', 1], ['b', '+2']]), '"a","1"\n"b","\'+2"')
})

test('audit actions are grouped and greetings follow the hour', () => {
  assert.equal(actionGroup('listing_suspend'), 'Listings')
  assert.equal(actionGroup('user_banned'), 'Users')
  assert.equal(actionGroup('verification_approved'), 'Verification')
  assert.equal(actionGroup('report_actioned'), 'Reports')
  assert.equal(actionGroup('settings_updated'), 'Settings')
  assert.equal(actionGroup('whatever'), 'Other')
  assert.equal(greeting(new Date(2026, 0, 1, 9)), 'Good morning')
  assert.equal(greeting(new Date(2026, 0, 1, 14)), 'Good afternoon')
  assert.equal(greeting(new Date(2026, 0, 1, 20)), 'Good evening')
})