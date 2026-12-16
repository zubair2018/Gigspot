import {
  addDoc,
  collection,
  doc,
  deleteDoc,
  getDoc,
  getDocs,
  increment,
  limit,
  limitToLast,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { auth, db } from './config'
import {
  APPLICATION_STATUS,
  JOB_STATUS,
  SKILL_STATUS,
  formatLocation,
} from '../shared/constants'

const JOBS = 'jobs'
const SKILLS = 'skills'
const USERS = 'users'
const CHATS = 'chats'
const PROFILES = 'profiles'
const APPLICATIONS = 'applications'

function mapDocs(snapshot) {
  return snapshot.docs.map(docSnap => ({
    id: docSnap.id,
    ...docSnap.data(),
  }))
}

// 'YYYY-MM-DD' (from <input type=date>) -> Firestore Timestamp (or null).
function toDeadline(value) {
  if (!value) return null
  if (value?.toDate) return value
  const date = new Date(`${value}T23:59:59`)
  return Number.isNaN(date.getTime()) ? null : Timestamp.fromDate(date)
}

// Keeps the legacy `location` string in sync with district + town.
function withLocation(data) {
  if (!data.district) return data
  return { ...data, location: formatLocation(data.district, data.town) }
}

const normalizeText = value => String(value || '').toLowerCase().replace(/\s+/g, ' ').trim()

// Spam protection (1/2): refuse an obvious duplicate of one of the user's own recent listings.
async function assertNotDuplicate(collectionName, uid, title, description) {
  const recent = await getDocs(
    query(
      collection(db, collectionName),
      where('postedBy.uid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(25),
    ),
  )

  const newTitle = normalizeText(title)
  const newStart = normalizeText(description).slice(0, 80)

  const duplicate = recent.docs.some(item => {
    const data = item.data()
    if (['deleted', 'closed'].includes(data.status)) return false
    return normalizeText(data.title) === newTitle || normalizeText(data.description).slice(0, 80) === newStart
  })

  if (duplicate) {
    const error = new Error('You already have a listing like this. Edit the existing one instead of posting it again.')
    error.code = 'gigspot/duplicate'
    throw error
  }
}

// Spam protection (2/2): every new listing is written together with this marker,
// and firestore.rules refuses a second listing within 30 seconds.
function stampListingLimit(batch, uid) {
  batch.set(doc(db, USERS, uid, 'meta', 'limits'), { lastListingAt: serverTimestamp() })
}

// In-app notification document (see the `notifications` rules for what is allowed).
export function notificationDoc(type, refId, { recipientUid, actorUid, title, body, link, idSuffix = '' }) {
  const prefix = { application_received: 'app_', application_update: 'upd_', invitation: 'inv_' }[type]
  return {
    id: `${prefix}${refId}${idSuffix}`,
    data: {
      recipientUid,
      actorUid,
      type,
      title: String(title).slice(0, 120),
      body: String(body || '').slice(0, 200),
      link,
      refId,
      read: false,
      createdAt: serverTimestamp(),
      expireAt: Timestamp.fromDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)),
    },
  }
}

// Profile sync: stores name / email / photo / verification state in Firestore `users`.
// Passwords are NOT stored here. Firebase Authentication keeps them as salted hashes.
export async function createOrUpdateUser(user) {
  if (!user?.uid) return

  const userRef = doc(db, USERS, user.uid)
  const existing = await getDoc(userRef)

  const userData = {
    uid: user.uid,
    name: (user.displayName || '').trim().length >= 2 ? user.displayName.trim().slice(0, 60) : 'Gigspot member',
    email: user.email || '',
    photo: user.photoURL || '',
    emailVerified: Boolean(user.emailVerified),
    provider: (user.providerData?.[0]?.providerId || 'password').slice(0, 40),
    lastLoginAt: serverTimestamp(),
  }

  if (!existing.exists()) {
    userData.createdAt = serverTimestamp()
  }

  await setDoc(userRef, userData, { merge: true })
}

// Public site settings (announcement banner + auto-approve switch). Cached per page load.
const DEFAULT_SETTINGS = {
  announcementEnabled: false,
  announcementText: '',
  announcementTone: 'info',
  autoApproveServices: false,
  // Verification will be a paid feature later. While false, nobody can request it.
  verificationOpen: false,
}
let settingsCache = null

export async function getSiteSettings(force = false) {
  if (settingsCache && !force) return settingsCache
  try {
    const snapshot = await getDoc(doc(db, 'siteSettings', 'main'))
    settingsCache = { ...DEFAULT_SETTINGS, ...(snapshot.exists() ? snapshot.data() : {}) }
  } catch (error) {
    console.warn('Could not load site settings:', error)
    settingsCache = { ...DEFAULT_SETTINGS }
  }
  return settingsCache
}

export async function createJob(jobData, user) {
  const { portfolioText, ...rawListingData } = jobData
  const listingData = withLocation({
    ...rawListingData,
    urgent: Boolean(rawListingData.urgent),
    deadline: toDeadline(rawListingData.deadline),
  })

  await assertNotDuplicate(JOBS, user.uid, listingData.title, listingData.description)

  const reference = doc(collection(db, JOBS))
  const batch = writeBatch(db)

  batch.set(reference, {
    ...listingData,
    portfolio: Array.isArray(jobData.portfolio) ? jobData.portfolio : [],

    type: 'job',

    postedBy: {
      uid: user.uid,
      name: user.displayName || 'User',
      photo: user.photoURL || '',
    },

    status: JOB_STATUS.PUBLISHED,
    publishedAt: serverTimestamp(),

    featured: false,
    featuredUntil: null,

    views: 0,
    applicantsCount: 0,

    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  stampListingLimit(batch, user.uid)

  await batch.commit()
  return reference.id
}

export async function createSkill(skillData, user) {
  const settings = await getSiteSettings(true)
  const author = await getProfile(user.uid).catch(() => null)
  const trusted = settings.autoApproveServices || author?.verificationStatus === 'verified'
  await assertNotDuplicate(SKILLS, user.uid, skillData.title, skillData.description)

  const reference = doc(collection(db, SKILLS))
  const batch = writeBatch(db)

  batch.set(reference, {
    ...withLocation(skillData),

    type: 'skill',

    postedBy: {
      uid: user.uid,
      name: user.displayName || 'User',
      photo: user.photoURL || '',
    },

    status: trusted ? SKILL_STATUS.PUBLISHED : SKILL_STATUS.PENDING_REVIEW,
    rejectionReason: '',

    isVerified: false,
    verifiedUntil: null,
    verificationPlan: null,
    verificationPaymentId: null,

    featured: false,
    featuredUntil: null,

    views: 0,

    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  stampListingLimit(batch, user.uid)

  await batch.commit()
  return reference.id
}

async function getMyListingsPage(collectionName, uid, cursor, pageSize) {
  const q = query(
    collection(db, collectionName),
    where('postedBy.uid', '==', uid),
    orderBy('createdAt', 'desc'),
    ...(cursor ? [startAfter(cursor)] : []),
    limit(Math.min(Math.max(Number(pageSize) || 30, 1), 50))
  )

  const snapshot = await getDocs(q)
  return {
    items: mapDocs(snapshot),
    cursor: snapshot.docs.length ? snapshot.docs[snapshot.docs.length - 1] : null,
    hasMore: snapshot.size === Math.min(Math.max(Number(pageSize) || 30, 1), 50),
  }
}

export async function getMyJobs(uid, cursor = null, pageSize = 30) {
  return getMyListingsPage(JOBS, uid, cursor, pageSize)
}

export async function getMySkills(uid, cursor = null, pageSize = 30) {
  return getMyListingsPage(SKILLS, uid, cursor, pageSize)
}

export async function getJob(id) {
  const snapshot = await getDoc(doc(db, JOBS, id))

  if (!snapshot.exists()) return null

  return {
    id: snapshot.id,
    ...snapshot.data(),
  }
}

export async function getSkill(id) {
  const snapshot = await getDoc(doc(db, SKILLS, id))

  if (!snapshot.exists()) return null

  return {
    id: snapshot.id,
    ...snapshot.data(),
  }
}

export async function updateJob(id, data) {
  await updateDoc(doc(db, JOBS, id), {
    ...withLocation({
      ...data,
      urgent: Boolean(data.urgent),
      deadline: toDeadline(data.deadline),
    }),
    updatedAt: serverTimestamp(),
  })
}

export async function setJobStatus(id, status) {
  await updateDoc(doc(db, JOBS, id), {
    status,
    updatedAt: serverTimestamp(),
  })
}

export async function updateSkill(id, data) {
  const settings = await getSiteSettings(true)
  const author = auth.currentUser ? await getProfile(auth.currentUser.uid).catch(() => null) : null
  const trusted = settings.autoApproveServices || author?.verificationStatus === 'verified'
  await updateDoc(doc(db, SKILLS, id), {
    ...withLocation(data),
    status: trusted ? SKILL_STATUS.PUBLISHED : SKILL_STATUS.PENDING_REVIEW,
    rejectionReason: '',
    updatedAt: serverTimestamp(),
  })
}

export async function setSkillStatus(id, status) {
  await updateDoc(doc(db, SKILLS, id), {
    status,
    updatedAt: serverTimestamp(),
  })
}

const SAVED_LISTINGS = 'savedListings'

function savedListingRef(uid, collectionName, listingId) {
  return doc(db, USERS, uid, SAVED_LISTINGS, `${collectionName}_${listingId}`)
}

export async function toggleSavedListing(collectionName, listingId, uid, isSaved) {
  if (!['jobs', 'skills'].includes(collectionName)) {
    throw new Error('Unsupported listing type.')
  }

  const reference = savedListingRef(uid, collectionName, listingId)
  if (isSaved) {
    await deleteDoc(reference)
    return
  }

  await setDoc(reference, {
    collectionName,
    listingId,
    createdAt: serverTimestamp(),
  })
}

export async function getSavedListingIds(uid) {
  const q = query(
    collection(db, USERS, uid, SAVED_LISTINGS),
    orderBy('createdAt', 'desc'),
    limit(200)
  )
  return mapDocs(await getDocs(q)).map(item => `${item.collectionName}_${item.listingId}`)
}

async function loadSavedListings(uid, collectionName) {
  const q = query(
    collection(db, USERS, uid, SAVED_LISTINGS),
    where('collectionName', '==', collectionName),
    limit(50)
  )
  const saved = mapDocs(await getDocs(q))
  const sourceCollection = collection(db, collectionName)
  const snapshots = await Promise.all(saved.map(item => getDoc(doc(sourceCollection, item.listingId))))

  return snapshots
    .filter(snapshot => snapshot.exists() && snapshot.data().status === 'published')
    .map(snapshot => ({ id: snapshot.id, ...snapshot.data() }))
    .sort((first, second) => {
      const firstTime = first.createdAt?.toMillis?.() || first.publishedAt?.toMillis?.() || 0
      const secondTime = second.createdAt?.toMillis?.() || second.publishedAt?.toMillis?.() || 0
      return secondTime - firstTime
    })
}

export async function getSavedJobs(uid) {
  return loadSavedListings(uid, JOBS)
}

export async function getSavedSkills(uid) {
  return loadSavedListings(uid, SKILLS)
}

export async function incrementJobViews(id) {
  await updateDoc(doc(db, JOBS, id), {
    views: increment(1),
  })
}

export async function incrementSkillViews(id) {
  await updateDoc(doc(db, SKILLS, id), {
    views: increment(1),
  })
}

export function makeChatId(uid1, uid2, entityId, entityType) {
  return `${[uid1, uid2].sort().join('_')}_${entityType}_${entityId}`
}

// The name other people see for you in a chat: your real account name, or a neutral label.
async function chatDisplayName(uid) {
  try {
    const snapshot = await getDoc(doc(db, USERS, uid))
    const name = snapshot.exists() ? String(snapshot.data().name || '') : ''
    return name.length >= 2 ? name : 'Gigspot member'
  } catch {
    return 'Gigspot member'
  }
}

export async function getOrCreateChat(
  entityId,
  entityTitle,
  entityType,
  senderUser,
  receiverUser
) {
  if (!senderUser?.uid || !receiverUser?.uid || senderUser.uid === receiverUser.uid) {
    throw new Error('You cannot start a conversation with yourself.')
  }

  const chatId = makeChatId(
    senderUser.uid,
    receiverUser.uid,
    entityId,
    entityType
  )

  const chatRef = doc(db, CHATS, chatId)
  const myName = await chatDisplayName(senderUser.uid)

  await runTransaction(db, async transaction => {
    const existing = await transaction.get(chatRef)
    if (existing.exists()) return

    transaction.set(chatRef, {
      entityId,
      entityTitle,
      entityType,
      participants: [senderUser.uid, receiverUser.uid],
      participantNames: {
        [senderUser.uid]: myName,
        [receiverUser.uid]: receiverUser.displayName || 'User',
      },
      participantPhotos: {
        [senderUser.uid]: '',
        [receiverUser.uid]: '',
      },
      lastMessage: '',
      lastMessageSender: '',
      lastRead: {},
      lastMessageAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    })
  })

  return chatId
}

// Message anyone who has a public profile (no gig needed). One conversation per pair of people.
export async function startDirectChat(me, profile) {
  if (!me?.uid || !profile?.uid || me.uid === profile.uid) {
    throw new Error('You cannot message yourself.')
  }

  // Whoever messaged first created the chat. Reuse it so the pair never gets two inboxes.
  const mine = makeChatId(me.uid, profile.uid, profile.uid, 'profile')
  const theirs = makeChatId(me.uid, profile.uid, me.uid, 'profile')

  for (const candidate of [mine, theirs]) {
    const found = await getDoc(doc(db, CHATS, candidate))
    if (found.exists()) return candidate
  }

  return getOrCreateChat(
    profile.uid,
    'Direct message',
    'profile',
    { uid: me.uid, displayName: me.displayName, photoURL: me.photoURL },
    { uid: profile.uid, displayName: profile.name, photoURL: '' },
  )
}

export async function sendMessage(chatId, senderUid, text) {
  const cleanText = text.trim()

  if (!cleanText) {
    throw new Error('Message cannot be empty.')
  }

  // Message + chat summary in ONE atomic batch (no Cloud Function needed).
  const batch = writeBatch(db)
  batch.set(doc(collection(db, CHATS, chatId, 'messages')), {
    senderUid,
    text: cleanText,
    createdAt: serverTimestamp(),
  })
  batch.update(doc(db, CHATS, chatId), {
    lastMessage: cleanText.slice(0, 2000),
    lastMessageAt: serverTimestamp(),
    lastMessageSender: senderUid,
    [`lastRead.${senderUid}`]: serverTimestamp(),
  })
  await batch.commit()
}

// Called when someone opens a conversation: clears their unread badge.
export async function markChatRead(chatId, uid) {
  await updateDoc(doc(db, CHATS, chatId), {
    [`lastRead.${uid}`]: serverTimestamp(),
  })
}

// Live inbox: updates the moment a message arrives (powers unread badges everywhere).
export function subscribeMyChats(uid, callback, onError) {
  const q = query(
    collection(db, CHATS),
    where('participants', 'array-contains', uid),
    orderBy('lastMessageAt', 'desc'),
    limit(100)
  )

  return onSnapshot(
    q,
    snapshot => callback(mapDocs(snapshot)),
    error => {
      console.error('Inbox subscription failed:', error)
      onError?.(error)
    }
  )
}

export function subscribeChat(chatId, callback, onError) {
  return onSnapshot(
    doc(db, CHATS, chatId),
    snapshot => callback(snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null),
    error => {
      console.error('Chat subscription failed:', error)
      onError?.(error)
    }
  )
}

export function subscribeMessages(chatId, callback, onError) {
  const q = query(
    collection(db, CHATS, chatId, 'messages'),
    orderBy('createdAt', 'asc'),
    limitToLast(100)
  )

  return onSnapshot(
    q,
    snapshot => callback(mapDocs(snapshot)),
    error => {
      console.error('Message subscription failed:', error)
      onError?.('Unable to load messages. Please refresh and try again.')
    }
  )
}

export async function getMyChats(uid) {
  const q = query(
    collection(db, CHATS),
    where('participants', 'array-contains', uid),
    orderBy('lastMessageAt', 'desc'),
    limit(100)
  )

  return mapDocs(await getDocs(q))
}

export async function getChat(chatId) {
  const snapshot = await getDoc(doc(db, CHATS, chatId))
  if (!snapshot.exists()) return null
  return { id: snapshot.id, ...snapshot.data() }
}
export async function getMarketplacePage(collectionName, cursor = null, pageSize = 20) {
  if (!['jobs', 'skills'].includes(collectionName)) {
    throw new Error('Unsupported marketplace listing type.')
  }

  const isSkills = collectionName === SKILLS
  const safePageSize = Math.min(Math.max(Number(pageSize) || 20, 1), 50)

  // The status filter MUST be part of the query: Firestore rules only allow
  // queries that are provably limited to readable documents, and filtering
  // server-side also stops pending/suspended items from eating up the page.
  const constraints = [
    where('status', '==', isSkills ? SKILL_STATUS.PUBLISHED : JOB_STATUS.PUBLISHED),
    orderBy('createdAt', 'desc'),
  ]

  if (cursor) constraints.push(startAfter(cursor))
  constraints.push(limit(safePageSize))

  const snapshot = await getDocs(query(collection(db, collectionName), ...constraints))

  return {
    items: mapDocs(snapshot),
    cursor: snapshot.docs.length ? snapshot.docs[snapshot.docs.length - 1] : null,
    hasMore: snapshot.size === safePageSize,
  }
}

// ───────────── Public profiles (talent directory) ─────────────
// `profiles/{uid}` holds ONLY public information. Private data (email, ban state) stays in `users`.
export async function getProfile(uid) {
  const snapshot = await getDoc(doc(db, PROFILES, uid))
  return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null
}

function nextVerificationStatus(current = 'none', requested = false) {
  if (current === 'verified') return 'verified'
  if (requested && ['none', 'rejected'].includes(current)) return 'pending'
  return current || 'none'
}

export async function saveProfile(user, data) {
  const reference = doc(db, PROFILES, user.uid)
  const existing = await getDoc(reference)

  const profile = {
    uid: user.uid,
    name: data.name.trim(),
    photo: user.photoURL || '',
    headline: (data.headline || '').trim(),
    bio: (data.bio || '').trim(),
    profileType: data.profileType,
    businessName: data.profileType === 'business' ? (data.businessName || '').trim() : '',
    district: data.district,
    town: data.district === 'Remote / Anywhere' ? '' : data.town,
    skills: data.skills || [],
    workMode: data.workMode,
    availabilityStatus: data.availabilityStatus,
    accountFocus: data.accountFocus,
    portfolio: data.portfolio || [],
    listed: Boolean(data.listed),
    // Owners can only ask for verification; admins grant it (see firestore.rules).
    verificationStatus: nextVerificationStatus(existing.exists() ? existing.data().verificationStatus : 'none', data.requestVerification),
    verificationNote: (data.verificationNote || '').trim().slice(0, 300),
    availableUntil: existing.exists() ? existing.data().availableUntil ?? null : null,
    updatedAt: serverTimestamp(),
    createdAt: existing.exists() ? existing.data().createdAt : serverTimestamp(),
  }

  await setDoc(reference, profile)
}

// "Available today": switches on until midnight and then expires by itself (the board is never stale).
export async function setAvailableToday(uid, on) {
  const end = new Date()
  end.setHours(23, 59, 59, 0)

  await updateDoc(doc(db, PROFILES, uid), {
    availableUntil: on ? Timestamp.fromDate(end) : null,
    updatedAt: serverTimestamp(),
  })
}

export async function listAvailableToday(count = 12) {
  const snapshot = await getDocs(
    query(
      collection(db, PROFILES),
      where('listed', '==', true),
      where('availableUntil', '>', Timestamp.now()),
      orderBy('availableUntil', 'asc'),
      limit(count),
    ),
  )
  return mapDocs(snapshot)
}

export async function listProfiles(cursor = null, pageSize = 24) {
  const constraints = [
    where('listed', '==', true),
    orderBy('updatedAt', 'desc'),
  ]
  if (cursor) constraints.push(startAfter(cursor))
  constraints.push(limit(pageSize))

  const snapshot = await getDocs(query(collection(db, PROFILES), ...constraints))

  return {
    items: mapDocs(snapshot),
    cursor: snapshot.docs.length ? snapshot.docs[snapshot.docs.length - 1] : null,
    hasMore: snapshot.size === pageSize,
  }
}

// ───────────── Applications ─────────────
// One application per person per gig: the document ID is `${gigId}_${applicantUid}`.
export const applicationId = (gigId, uid) => `${gigId}_${uid}`

export async function getMyApplication(gigId, uid) {
  const snapshot = await getDoc(doc(db, APPLICATIONS, applicationId(gigId, uid)))
  return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null
}

export async function applyToGig(gig, user, form, profile = null) {
  if (!user?.uid || user.uid === gig.postedBy?.uid) {
    throw new Error('You cannot apply to your own gig.')
  }

  // Open a private chat with the client so they can talk straight after applying.
  let chatId = ''
  try {
    chatId = await getOrCreateChat(
      gig.id,
      gig.title,
      'job',
      { uid: user.uid, displayName: user.displayName, photoURL: user.photoURL },
      { uid: gig.postedBy.uid, displayName: gig.postedBy.name, photoURL: gig.postedBy.photo },
    )
  } catch (error) {
    console.warn('Could not open chat while applying:', error)
  }

  const applicationRef = doc(db, APPLICATIONS, applicationId(gig.id, user.uid))
  const batch = writeBatch(db)

  batch.set(applicationRef, {
    gigId: gig.id,
    gigTitle: gig.title,
    gigOwnerUid: gig.postedBy.uid,
    applicantUid: user.uid,
    applicantName: (profile?.name || user.displayName || 'Gigspot member').slice(0, 80),
    applicantPhoto: user.photoURL || '',
    applicantHeadline: (profile?.headline || '').slice(0, 80),
    proposal: form.proposal.trim(),
    expectedPrice: Number(form.expectedPrice),
    availabilityNote: (form.availabilityNote || '').trim(),
    chatId,
    status: APPLICATION_STATUS.PENDING,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })

  // Public "N applicants" counter: allowed by the rules only together with a NEW application.
  batch.update(doc(db, JOBS, gig.id), { applicantsCount: increment(1) })

  const notice = notificationDoc('application_received', applicationRef.id, {
    recipientUid: gig.postedBy.uid,
    actorUid: user.uid,
    title: 'New applicant',
    body: `${profile?.name || user.displayName || 'Someone'} applied to “${gig.title}”`,
    link: `/gig/${gig.id}/applicants`,
  })
  batch.set(doc(db, 'notifications', notice.id), notice.data)

  await batch.commit()

  return chatId
}

const byNewest = (first, second) =>
  (second.createdAt?.toMillis?.() || 0) - (first.createdAt?.toMillis?.() || 0)

export async function getMyApplications(uid) {
  const snapshot = await getDocs(
    query(collection(db, APPLICATIONS), where('applicantUid', '==', uid), limit(100)),
  )
  return mapDocs(snapshot).sort(byNewest)
}

// Everything people applied for on MY gigs (dashboard counts).
export async function getApplicationsForOwner(uid) {
  const snapshot = await getDocs(
    query(collection(db, APPLICATIONS), where('gigOwnerUid', '==', uid), limit(300)),
  )
  return mapDocs(snapshot).sort(byNewest)
}

export async function getGigApplications(gigId, ownerUid) {
  const snapshot = await getDocs(
    query(
      collection(db, APPLICATIONS),
      where('gigOwnerUid', '==', ownerUid),
      where('gigId', '==', gigId),
      limit(200),
    ),
  )
  return mapDocs(snapshot).sort(byNewest)
}

const STATUS_MESSAGES = {
  shortlisted: 'You were shortlisted',
  accepted: 'You were accepted',
  rejected: 'Your application was not selected',
  completed: 'The work was marked as completed',
}

// Owner decision. Pass the whole application so the applicant can be notified in the same batch.
export async function setApplicationStatus(application, status, actor) {
  const batch = writeBatch(db)
  batch.update(doc(db, APPLICATIONS, application.id), {
    status,
    updatedAt: serverTimestamp(),
  })

  if (actor?.uid && STATUS_MESSAGES[status] && application.applicantUid !== actor.uid) {
    const notice = notificationDoc('application_update', application.id, {
      recipientUid: application.applicantUid,
      actorUid: actor.uid,
      title: STATUS_MESSAGES[status],
      body: application.gigTitle,
      link: status === 'completed' ? '/dashboard' : `/job/${application.gigId}`,
      idSuffix: `_${status}`,
    })
    batch.set(doc(db, 'notifications', notice.id), notice.data)
  }

  await batch.commit()
}

export async function withdrawApplication(id) {
  await updateDoc(doc(db, APPLICATIONS, id), {
    status: APPLICATION_STATUS.WITHDRAWN,
    updatedAt: serverTimestamp(),
  })
}

// Featured opportunities (free for now; admins choose them).
export async function getFeaturedGigs(count = 6) {
  const snapshot = await getDocs(
    query(
      collection(db, JOBS),
      where('status', '==', JOB_STATUS.PUBLISHED),
      where('featured', '==', true),
      orderBy('createdAt', 'desc'),
      limit(count),
    ),
  )
  return mapDocs(snapshot)
}

// A person's live (public) gigs or services, for their public profile page.
export async function getPublicListingsByUser(collectionName, uid) {
  if (!['jobs', 'skills'].includes(collectionName)) return []

  const snapshot = await getDocs(
    query(
      collection(db, collectionName),
      where('postedBy.uid', '==', uid),
      where('status', '==', 'published'),
      limit(20),
    ),
  )

  return mapDocs(snapshot).sort(byNewest)
}