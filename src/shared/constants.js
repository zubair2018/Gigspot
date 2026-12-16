// ───────────── Categories (8) with subcategories ─────────────
export const CATEGORY_TREE = {
  'Technology': [
    'React developer', 'WordPress developer', 'Full-stack developer',
    'Mobile app developer', 'Data analyst', 'IT support',
  ],
  'Design & Creative': [
    'Graphic designer', 'UI/UX designer', 'Logo & branding',
    'Illustrator', 'Print & packaging design', 'Handicraft & product design',
  ],
  'Video & Photography': [
    'Wedding photographer', 'Event photographer', 'Videographer',
    'Video editor', 'Product photographer', 'Drone operator',
  ],
  'Marketing': [
    'Social media manager', 'SEO specialist', 'Content creator',
    'Copywriter', 'Ads & performance marketing', 'Brand promoter',
  ],
  'Events': [
    'Event assistant', 'Host / MC', 'Decorator', 'Catering helper',
    'Event coordinator', 'Photographer', 'Videographer',
  ],
  'Education': [
    'School tutor', 'College & exam coaching', 'Language trainer',
    'Skill trainer', 'Academic assistance', 'Music & art teacher',
  ],
  'Business Support': [
    'Data entry', 'Virtual assistant', 'Sales representative',
    'Accounting & bookkeeping', 'Customer support', 'Field executive',
  ],
  'Local Services': [
    'Electrician', 'Plumber', 'Carpenter', 'Painter', 'Mechanic',
    'Driver', 'Tailor', 'Beautician & mehendi', 'Cleaning & housekeeping',
    'Other skilled work',
  ],
}

export const CATEGORIES = Object.keys(CATEGORY_TREE)

export const OTHER_SUBCATEGORY = 'Other'

export function subcategoriesFor(category) {
  return [...(CATEGORY_TREE[category] || []), OTHER_SUBCATEGORY]
}

// Listings created before the category restructure keep working.
export const LEGACY_CATEGORY_MAP = {
  Tech: 'Technology',
  Design: 'Design & Creative',
  Local: 'Local Services',
  Content: 'Marketing',
  Education: 'Education',
}

export const LEGACY_CATEGORIES = Object.keys(LEGACY_CATEGORY_MAP)

export function normalizeCategory(category) {
  return LEGACY_CATEGORY_MAP[category] || category
}

export const CATEGORY_ICONS = {
  'Technology': '💻',
  'Design & Creative': '🎨',
  'Video & Photography': '📸',
  'Marketing': '📣',
  'Events': '🎉',
  'Education': '📚',
  'Business Support': '🗂️',
  'Local Services': '🛠️',
}

// ───────────── Jammu & Kashmir locations ─────────────
export const REMOTE_LOCATION = 'Remote / Anywhere'

export const DISTRICTS = {
  Kashmir: {
    Srinagar: ['Srinagar City', 'Lal Chowk', 'Rajbagh', 'Hyderpora', 'Nowgam', 'Batamaloo', 'Hazratbal', 'Rawalpora', 'Bemina', 'Dalgate'],
    Budgam: ['Budgam', 'Chadoora', 'Beerwah', 'Khag', 'Magam'],
    Baramulla: ['Baramulla', 'Sopore', 'Pattan', 'Tangmarg', 'Uri'],
    Bandipora: ['Bandipora', 'Sumbal', 'Hajin', 'Gurez'],
    Ganderbal: ['Ganderbal', 'Kangan', 'Lar'],
    Anantnag: ['Anantnag', 'Bijbehara', 'Pahalgam', 'Dooru', 'Achabal'],
    Kulgam: ['Kulgam', 'Devsar', 'Yaripora'],
    Pulwama: ['Pulwama', 'Tral', 'Awantipora', 'Pampore'],
    Shopian: ['Shopian', 'Zainapora'],
    Kupwara: ['Kupwara', 'Handwara', 'Lolab', 'Langate'],
  },
  Jammu: {
    Jammu: ['Jammu City', 'Gandhi Nagar', 'Channi Himmat', 'Bathindi', 'Akhnoor', 'R.S. Pura', 'Bishnah'],
    Samba: ['Samba', 'Vijaypur', 'Ghagwal'],
    Kathua: ['Kathua', 'Hiranagar', 'Basohli', 'Billawar'],
    Udhampur: ['Udhampur', 'Ramnagar', 'Chenani'],
    Reasi: ['Reasi', 'Katra', 'Pouni'],
    Rajouri: ['Rajouri', 'Nowshera', 'Sunderbani', 'Thanamandi'],
    Poonch: ['Poonch', 'Mendhar', 'Surankote'],
    Doda: ['Doda', 'Bhaderwah', 'Thathri'],
    Kishtwar: ['Kishtwar', 'Paddar'],
    Ramban: ['Ramban', 'Banihal', 'Batote'],
  },
}

export const DISTRICT_LIST = [
  ...Object.keys(DISTRICTS.Kashmir),
  ...Object.keys(DISTRICTS.Jammu),
]

export const DISTRICT_OPTIONS = [REMOTE_LOCATION, ...DISTRICT_LIST]

export const OTHER_TOWN = 'Other'

export function townsFor(district) {
  const all = { ...DISTRICTS.Kashmir, ...DISTRICTS.Jammu }
  return [...(all[district] || []), OTHER_TOWN]
}

export function formatLocation(district, town) {
  if (!district) return ''
  if (district === REMOTE_LOCATION) return REMOTE_LOCATION
  return town && town !== OTHER_TOWN ? `${town}, ${district}` : district
}

// ───────────── Gigs ─────────────
export const GIG_TYPES = {
  'one-day': 'One-day gig',
  'weekend': 'Weekend gig',
  'short-term': 'Short-term job',
  'part-time': 'Part-time',
  'freelance': 'Freelance project',
  'remote': 'Remote work',
}

export const GIG_TYPE_KEYS = Object.keys(GIG_TYPES)

export const WORK_MODES = {
  onsite: 'On-site',
  remote: 'Remote',
  hybrid: 'Hybrid',
}

export const PAY_TYPES = ['/project', '/month', '/day', '/hour', '/job']

// How a gig is paid. Paid vs unpaid is always shown clearly on cards and detail pages.
export const BUDGET_TYPES = {
  fixed: 'Fixed price',
  hourly: 'Hourly rate',
  negotiable: 'Negotiable',
  unpaid: 'Unpaid / volunteer',
}
export const BUDGET_TYPE_KEYS = Object.keys(BUDGET_TYPES)

// ───────────── Profiles ─────────────
export const AVAILABILITY_STATUS = {
  available: 'Available for work',
  busy: 'Busy right now',
  hiring: 'Hiring',
  away: 'Not taking work',
}

export const ACCOUNT_FOCUS = {
  both: 'I want to work and hire',
  work: 'I am looking for work',
  hire: 'I am looking to hire',
}

export const PROFILE_TYPES = {
  individual: 'Freelancer', // stored as 'individual'; only the label changed
  business: 'Business',
}

// ───────────── Applications ─────────────
export const APPLICATION_STATUS = {
  PENDING: 'pending',
  SHORTLISTED: 'shortlisted',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
  WITHDRAWN: 'withdrawn',
  COMPLETED: 'completed',
}

export const APPLICATION_LABELS = {
  pending: 'Under review',
  shortlisted: 'Shortlisted',
  accepted: 'Accepted',
  rejected: 'Not selected',
  withdrawn: 'Withdrawn',
  completed: 'Completed',
}

// ───────────── Trust & safety ─────────────
export const VERIFICATION_STATUS = {
  none: 'Not verified',
  pending: 'Verification pending',
  verified: 'Verified',
  rejected: 'Verification declined',
}

export const REPORT_REASONS = {
  spam: 'Spam or duplicate listing',
  scam: 'Scam, fraud or asks for money upfront',
  inappropriate: 'Inappropriate or offensive content',
  fake: 'Fake profile or misleading information',
  harassment: 'Harassment or unsafe behaviour',
  other: 'Something else',
}

export const REPORT_TARGETS = ['gig', 'service', 'user']

export const INVITE_LABELS = {
  pending: 'Waiting for reply',
  accepted: 'Accepted',
  declined: 'Declined',
}

// Minimum seconds between two new listings by the same account (enforced by firestore.rules).
export const LISTING_COOLDOWN_SECONDS = 30

// ───────────── Listing statuses ─────────────
export const JOB_STATUS = {
  PUBLISHED: 'published',
  PAUSED: 'paused',
  CLOSED: 'closed',
  SUSPENDED: 'suspended',
  DELETED: 'deleted',
  // Retained only to display legacy records; new listings are free.
  PENDING_PAYMENT: 'pending_payment',
}

export const SKILL_STATUS = {
  PENDING_REVIEW: 'pending_review',
  PUBLISHED: 'published',
  REJECTED: 'rejected',
  PAUSED: 'paused',
  SUSPENDED: 'suspended',
  DELETED: 'deleted',
  // Retained only to identify legacy records; new services use moderation.
  ACTIVE: 'active',
}

export const USER_ROLES = {
  USER: 'user',
  ADMIN: 'admin',
  MODERATOR: 'moderator',
}