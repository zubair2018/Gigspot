import {
  collection,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  Timestamp,
  where,
} from 'firebase/firestore'
import { db } from '../firebase/config'
import { CATEGORIES, DISTRICT_OPTIONS } from '../shared/constants'
import { addDays, lastNDays, mergeFeed, startOfDay } from './analytics'

// Everything on the Overview comes from here. It uses server-side COUNT queries (cheap: about one
// read per 1,000 documents counted) instead of downloading documents, so the dashboard stays fast
// and does not eat the free daily quota.

const col = name => collection(db, name)
const count = async q => (await getCountFromServer(q)).data().count
const ts = date => Timestamp.fromDate(date)

const since = (name, date) => count(query(col(name), where('createdAt', '>=', ts(date))))
const between = (name, start, end) =>
  count(query(col(name), where('createdAt', '>=', ts(start)), where('createdAt', '<', ts(end))))
const equal = (name, field, value) => count(query(col(name), where(field, '==', value)))

const toDate = value => (value?.toDate ? value.toDate() : null)

async function recent(name, size, mapper, field = 'createdAt') {
  const snapshot = await getDocs(query(col(name), orderBy(field, 'desc'), limit(size)))
  return snapshot.docs.map(item => mapper({ id: item.id, ...item.data() })).filter(Boolean)
}

export async function getDashboardData(days = 14) {
  const now = new Date()
  const today = startOfDay(now)
  const weekStart = addDays(today, -6)
  const prevWeekStart = addDays(today, -13)
  const monthStart = addDays(today, -29)
  const dayList = lastNDays(days, now)

  const GROWTH = ['users', 'jobs', 'skills', 'applications']

  const [
    totals, windows, previousWeek, series, districts, categories, feed, pending, availableToday,
  ] = await Promise.all([
    // ── totals ──
    (async () => {
      const [
        users, profiles, listed, verified, jobs, jobsLive, jobsSuspended, skills, skillsLive, skillsPending,
        skillsSuspended, applications, accepted, completed, rejected, reviews, invitations, invitesAccepted,
        reports, reportsOpen, banned, verificationPending, emailVerified, google,
      ] = await Promise.all([
        count(query(col('users'))),
        count(query(col('profiles'))),
        equal('profiles', 'listed', true),
        equal('profiles', 'verificationStatus', 'verified'),
        count(query(col('jobs'))),
        equal('jobs', 'status', 'published'),
        equal('jobs', 'status', 'suspended'),
        count(query(col('skills'))),
        equal('skills', 'status', 'published'),
        equal('skills', 'status', 'pending_review'),
        equal('skills', 'status', 'suspended'),
        count(query(col('applications'))),
        equal('applications', 'status', 'accepted'),
        equal('applications', 'status', 'completed'),
        equal('applications', 'status', 'rejected'),
        count(query(col('reviews'))),
        count(query(col('invitations'))),
        equal('invitations', 'status', 'accepted'),
        count(query(col('reports'))),
        equal('reports', 'status', 'open'),
        equal('users', 'banned', true),
        equal('profiles', 'verificationStatus', 'pending'),
        equal('users', 'emailVerified', true),
        equal('users', 'provider', 'google.com'),
      ])
      return {
        users, profiles, listed, verified, jobs, jobsLive, jobsSuspended, skills, skillsLive, skillsPending,
        skillsSuspended, applications, accepted, completed, rejected, reviews, invitations, invitesAccepted,
        reports, reportsOpen, banned, verificationPending, emailVerified, google,
      }
    })(),

    // ── new today / last 7 days / last 30 days ──
    (async () => {
      const result = {}
      await Promise.all(
        [...GROWTH, 'reviews'].map(async name => {
          const [t, w, m] = await Promise.all([since(name, today), since(name, weekStart), since(name, monthStart)])
          result[name] = { today: t, week: w, month: m }
        }),
      )
      return result
    })(),

    // ── previous 7 days (to show growth) ──
    (async () => {
      const result = {}
      await Promise.all(GROWTH.map(async name => { result[name] = await between(name, prevWeekStart, weekStart) }))
      return result
    })(),

    // ── one number per day, for the trend chart ──
    (async () => {
      const result = {}
      await Promise.all(
        GROWTH.map(async name => {
          result[name] = await Promise.all(dayList.map(day => between(name, day.start, day.end)))
        }),
      )
      return result
    })(),

    // ── demand (gigs) vs supply (talent) by district ──
    Promise.all(
      DISTRICT_OPTIONS.map(async district => ({
        district,
        gigs: await equal('jobs', 'district', district),
        talent: await equal('profiles', 'district', district),
      })),
    ),

    // ── categories ──
    Promise.all(
      CATEGORIES.map(async name => ({
        name,
        gigs: await equal('jobs', 'category', name),
        services: await equal('skills', 'category', name),
      })),
    ),

    // ── live feed: every recent move on the platform ──
    Promise.all([
      recent('users', 6, u => ({ id: `u-${u.id}`, type: 'user', icon: '☺', title: `New user: ${u.name || 'Unnamed'}`, subtitle: u.email, at: toDate(u.createdAt), tab: 'users' })),
      recent('jobs', 6, j => ({ id: `j-${j.id}`, type: 'gig', icon: '▤', title: `Gig posted: ${j.title}`, subtitle: `${j.postedBy?.name || ''} · ${j.district || j.location || ''}`, at: toDate(j.createdAt), tab: 'jobs', link: `/job/${j.id}` })),
      recent('skills', 6, s => ({ id: `s-${s.id}`, type: 'service', icon: '✦', title: `Service posted: ${s.title}`, subtitle: `${s.postedBy?.name || ''} · ${s.status}`, at: toDate(s.createdAt), tab: 'services', link: `/job/${s.id}` })),
      recent('applications', 6, a => ({ id: `a-${a.id}`, type: 'application', icon: '✉', title: `${a.applicantName || 'Someone'} applied to “${a.gigTitle}”`, subtitle: `Status: ${a.status}`, at: toDate(a.createdAt), tab: 'applications' })),
      recent('reviews', 5, r => ({ id: `r-${r.id}`, type: 'review', icon: '★', title: `${r.reviewerName || 'Someone'} left ${r.rating}★ on “${r.gigTitle}”`, subtitle: r.comment ? r.comment.slice(0, 80) : '', at: toDate(r.createdAt), tab: 'reviews' })),
      recent('reports', 5, r => ({ id: `rp-${r.id}`, type: 'report', icon: '⚑', title: `Report: ${r.reason} on “${r.targetTitle || r.targetId}”`, subtitle: `Status: ${r.status}`, at: toDate(r.createdAt), tab: 'reports' })),
      recent('invitations', 4, i => ({ id: `i-${i.id}`, type: 'invitation', icon: '⚡', title: `${i.fromName} invited ${i.toName}`, subtitle: i.title, at: toDate(i.createdAt), tab: 'invitations' })),
      recent('adminAudit', 6, a => ({ id: `ad-${a.id}`, type: 'admin', icon: '⚙', title: `Admin action: ${String(a.action || '').replace(/_/g, ' ')}`, subtitle: `${a.listingTitle || a.targetEmail || ''} · ${a.actorEmail || ''}`, at: toDate(a.createdAt), tab: 'activity' })),
    ]).then(groups => mergeFeed(groups, 24)),

    // ── review queue (services waiting for approval) ──
    getDocs(query(col('skills'), where('status', '==', 'pending_review'), orderBy('createdAt', 'desc'), limit(6)))
      .then(snapshot => snapshot.docs.map(item => ({ id: item.id, ...item.data() }))),

    // ── talent who switched on "available today" ──
    count(query(col('profiles'), where('listed', '==', true), where('availableUntil', '>', Timestamp.now()))),
  ])

  const gigsCount = totals.jobs || 0

  return {
    generatedAt: now,
    days: dayList,
    totals: { ...totals, availableToday },
    windows,
    previousWeek,
    series,
    districts: districts.filter(item => item.gigs || item.talent).sort((a, b) => (b.gigs + b.talent) - (a.gigs + a.talent)),
    categories,
    feed,
    pending,
    health: {
      applicantsPerGig: gigsCount ? Math.round((totals.applications / gigsCount) * 10) / 10 : 0,
      hireRate: totals.applications ? Math.round(((totals.accepted + totals.completed) / totals.applications) * 100) : 0,
      completionRate: (totals.accepted + totals.completed) ? Math.round((totals.completed / (totals.accepted + totals.completed)) * 100) : 0,
      profileRate: totals.users ? Math.round((totals.profiles / totals.users) * 100) : 0,
      listedRate: totals.profiles ? Math.round((totals.listed / totals.profiles) * 100) : 0,
      verifiedEmailRate: totals.users ? Math.round((totals.emailVerified / totals.users) * 100) : 0,
      inviteAcceptRate: totals.invitations ? Math.round((totals.invitesAccepted / totals.invitations) * 100) : 0,
    },
  }
}