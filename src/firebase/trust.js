import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { db } from './config'
import { getOrCreateChat, notificationDoc } from './db'

const mapDocs = snapshot => snapshot.docs.map(item => ({ id: item.id, ...item.data() }))
const newest = (a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)

// ───────────── Notifications (in-app) ─────────────
export function subscribeNotifications(uid, callback, onError) {
  const q = query(
    collection(db, 'notifications'),
    where('recipientUid', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(30),
  )
  return onSnapshot(q, snapshot => callback(mapDocs(snapshot)), onError)
}

export async function markNotificationRead(id) {
  await updateDoc(doc(db, 'notifications', id), { read: true })
}

export async function markAllNotificationsRead(items) {
  const unread = items.filter(item => !item.read).slice(0, 400)
  if (!unread.length) return
  const batch = writeBatch(db)
  unread.forEach(item => batch.update(doc(db, 'notifications', item.id), { read: true }))
  await batch.commit()
}

export async function deleteNotification(id) {
  await deleteDoc(doc(db, 'notifications', id))
}

// ───────────── Reviews (only after a completed gig) ─────────────
export const reviewId = (applicationId, uid) => `${applicationId}_${uid}`

export async function hasReviewed(applicationId, uid) {
  const snapshot = await getDoc(doc(db, 'reviews', reviewId(applicationId, uid)))
  return snapshot.exists()
}

// role = 'client' (the gig owner reviews the worker) | 'freelancer' (the worker reviews the client)
export async function submitReview({ application, reviewer, role, rating, comment }) {
  const revieweeUid = role === 'client' ? application.applicantUid : application.gigOwnerUid

  await setDoc(doc(db, 'reviews', reviewId(application.id, reviewer.uid)), {
    applicationId: application.id,
    gigId: application.gigId,
    gigTitle: application.gigTitle.slice(0, 120),
    reviewerUid: reviewer.uid,
    revieweeUid,
    reviewerName: (reviewer.displayName || 'gigspot.in member').slice(0, 80),
    reviewerRole: role,
    rating: Number(rating),
    comment: (comment || '').trim().slice(0, 600),
    createdAt: serverTimestamp(),
  })
}

export async function getReviewsFor(uid) {
  const snapshot = await getDocs(
    query(collection(db, 'reviews'), where('revieweeUid', '==', uid), orderBy('createdAt', 'desc'), limit(50)),
  )
  return mapDocs(snapshot)
}

// ───────────── Reports ─────────────
export async function submitReport(reporter, { targetType, targetId, targetOwnerUid, targetTitle, reason, details }) {
  await setDoc(doc(db, 'reports', `${reporter.uid}_${targetType}_${targetId}`), {
    reporterUid: reporter.uid,
    targetType,
    targetId,
    targetOwnerUid,
    targetTitle: String(targetTitle || '').slice(0, 120),
    reason,
    details: (details || '').trim().slice(0, 600),
    status: 'open',
    createdAt: serverTimestamp(),
  })
}

// ───────────── Blocking ─────────────
export async function getBlockedIds(uid) {
  const snapshot = await getDocs(collection(db, 'users', uid, 'blocked'))
  return snapshot.docs.map(item => item.id)
}

export async function blockUser(uid, blockedUid) {
  await setDoc(doc(db, 'users', uid, 'blocked', blockedUid), {
    blockedUid,
    createdAt: serverTimestamp(),
  })
}

export async function unblockUser(uid, blockedUid) {
  await deleteDoc(doc(db, 'users', uid, 'blocked', blockedUid))
}

// ───────────── QuickHire invitations ─────────────
export const inviteId = (fromUid, toUid, gigId) => `${fromUid}_${toUid}_${gigId || 'direct'}`

// Businesses can invite talent without posting a gig first (gig is optional).
export async function sendInvitation({ from, toProfile, gig = null, message }) {
  const gigId = gig?.id || ''
  const id = inviteId(from.uid, toProfile.uid, gigId)
  const fromName = (from.displayName || 'gigspot.in member').slice(0, 80)
  const title = gig ? gig.title.slice(0, 120) : 'Direct invitation'

  const batch = writeBatch(db)
  batch.set(doc(db, 'invitations', id), {
    fromUid: from.uid,
    toUid: toProfile.uid,
    fromName,
    toName: (toProfile.name || 'gigspot.in member').slice(0, 80),
    title,
    gigId,
    message: message.trim().slice(0, 600),
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })

  const notice = notificationDoc('invitation', id, {
    recipientUid: toProfile.uid,
    actorUid: from.uid,
    title: `${fromName} invited you`,
    body: gig ? `For “${gig.title}”` : message.trim(),
    link: '/dashboard',
  })
  batch.set(doc(db, 'notifications', notice.id), notice.data)

  await batch.commit()
  return id
}

export async function getMyInvitations(uid) {
  const [received, sent] = await Promise.all([
    getDocs(query(collection(db, 'invitations'), where('toUid', '==', uid), limit(100))),
    getDocs(query(collection(db, 'invitations'), where('fromUid', '==', uid), limit(100))),
  ])
  return {
    received: mapDocs(received).sort(newest),
    sent: mapDocs(sent).sort(newest),
  }
}

export async function respondToInvitation(invitation, status) {
  await updateDoc(doc(db, 'invitations', invitation.id), {
    status,
    updatedAt: serverTimestamp(),
  })
}

// Opens (or creates) the private chat for an ACCEPTED invitation.
export async function openInviteChat(invitation, me) {
  const iAmSender = invitation.fromUid === me.uid
  return getOrCreateChat(
    invitation.id,
    invitation.title,
    'invite',
    { uid: me.uid, displayName: me.displayName, photoURL: me.photoURL },
    {
      uid: iAmSender ? invitation.toUid : invitation.fromUid,
      displayName: iAmSender ? invitation.toName : invitation.fromName,
      photoURL: '',
    },
  )
}