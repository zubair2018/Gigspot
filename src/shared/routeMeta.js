import { ADMIN_PATH } from './adminPath.js'

const SITE = 'gigspot.in'


export const DEFAULT_META = {
  title: 'GigSpot Kashmir | Find Local Gigs & Hire Talent',
  description:
    'Find local gigs, discover work opportunities and hire talented people in Kashmir. GigSpot connects students, freelancers, skilled individuals, businesses and startups across Jammu and Kashmir.',
  noindex: false,
}


const page = (title, description, noindex = false) => ({ title: `${title} · ${SITE}`, description, noindex })
const hidden = title => page(title, '', true)

// Which page is this? [path prefix, meta]. Private pages are marked noindex so search engines skip them.
const RULES = [
  [
  '/explore',
  page(
    'Explore Gigs and Local Talent in Kashmir',
    'Discover local work opportunities, freelance gigs, services and skilled professionals across Jammu and Kashmir. Find opportunities or connect with local talent.'
  ),
],
  ['/talent', page('Talent directory', 'Find trusted freelancers and local professionals near you, including people available today.')],
  ['/job', page('Gig details', 'See the details of this gig or service and apply or message on gigspot.in.')],
  ['/u', page('Profile', 'View this profile, skills, reviews and availability on gigspot.in.')],
  ['/business', page('Business profile', 'View this business, its hiring history and open gigs on gigspot.in.')],
  ['/help', page('Help centre', 'Answers to common questions about gigspot.in: free access, verification, safety, messages and reporting.')],
  ['/terms', page('Terms of Use', 'The terms for using gigspot.in.')],
  ['/privacy', page('Privacy Policy', 'How gigspot.in collects and uses personal information.')],
  ['/safety', page('Safety guidelines', 'Stay safe when hiring or working through gigspot.in.')],
  ['/signin', page('Sign in', 'Sign in to gigspot.in to find work, hire talent and chat.')],
  ['/signup', page('Create your free account', 'Create a free gigspot.in account to post gigs, apply and message.')],
  ['/forgot-password', page('Reset your password', 'Reset your gigspot.in password.')],

  // private: never shown in search results
  [ADMIN_PATH, hidden('Admin')],
  ['/dashboard', hidden('Dashboard')],
  ['/messages', hidden('Messages')],
  ['/chat', hidden('Conversation')],
  ['/notifications', hidden('Notifications')],
  ['/profile', hidden('Edit profile')],
  ['/post-job', hidden('Post a gig')],
  ['/post-skill', hidden('Offer a service')],
  ['/post', hidden('Post')],
  ['/edit-skill', hidden('Edit service')],
  ['/edit', hidden('Edit gig')],
  ['/my-jobs', hidden('My gigs')],
  ['/my-skills', hidden('My services')],
  ['/saved', hidden('Saved')],
  ['/gig', hidden('Applicants')],
  ['/verify-email', hidden('Verify your email')],
]

export const NOT_FOUND_META = page('Page not found', '', true)

export function getRouteMeta(pathname = '/') {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/') return DEFAULT_META

  const match = RULES.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`))
  return match ? match[1] : NOT_FOUND_META
}