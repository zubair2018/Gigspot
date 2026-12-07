import {
  REMOTE_LOCATION,
  normalizeCategory,
  subcategoriesFor,
  townsFor,
} from './constants.js'
import { parsePortfolio, parseTags } from './validation.js'

export function emptyListingForm(type = 'job') {
  return {
    title: '',
    category: 'Technology',
    subcategory: '',
    district: '',
    town: '',
    description: '',
    payMin: '',
    payMax: '',
    payType: '/project',
    tags: '',
    availability: type === 'job' ? 'onsite' : 'remote',
    gigType: type === 'job' ? 'freelance' : '',
    urgent: false,
    deadline: '',
    budgetType: 'fixed',
    duration: '',
    portfolioText: '',
  }
}

// Firestore Timestamp | Date -> 'YYYY-MM-DD' for <input type="date">
function toDateInput(value) {
  const date = value?.toDate ? value.toDate() : value instanceof Date ? value : null
  if (!date) return ''
  const pad = number => String(number).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

// Turns a saved listing (old or new format) into form state.
export function formFromListing(listing, type = 'job') {
  const category = normalizeCategory(listing.category) || 'Technology'
  const subcategory = subcategoriesFor(category).includes(listing.subcategory) ? listing.subcategory : ''
  const district = listing.district || ''
  const town = townsFor(district).includes(listing.town) ? listing.town : ''

  return {
    title: listing.title || '',
    category,
    subcategory,
    district,
    town,
    description: listing.description || '',
    payMin: listing.payMin ?? '',
    payMax: listing.payMax ?? '',
    payType: listing.payType || '/project',
    tags: (listing.tags || []).join(', '),
    availability: listing.availability || (type === 'job' ? 'onsite' : 'remote'),
    gigType: listing.gigType || (type === 'job' ? 'freelance' : ''),
    urgent: Boolean(listing.urgent),
    deadline: toDateInput(listing.deadline),
    budgetType: listing.budgetType || 'fixed',
    duration: listing.duration || '',
    portfolioText: (listing.portfolio || [])
      .map(link => `${link.label || ''}${link.label ? ' | ' : ''}${link.url || ''}`)
      .join('\n'),
  }
}

// Form state -> the exact fields stored in Firestore (matches firestore.rules).
export function listingPayload(form, type = 'job') {
  const isGig = type === 'job'
  const budgetType = isGig ? form.budgetType : 'fixed'
  const hasMoney = budgetType === 'fixed' || budgetType === 'hourly'

  const payload = {
    title: form.title.trim(),
    category: form.category,
    subcategory: form.subcategory,
    district: form.district,
    town: form.district === REMOTE_LOCATION ? '' : form.town,
    description: form.description.trim(),
    payMin: hasMoney ? Number(form.payMin) : 0,
    payMax: hasMoney ? Number(form.payMax) : 0,
    payType: budgetType === 'hourly' ? '/hour' : form.payType === '/hour' && isGig ? '/project' : form.payType,
    tags: parseTags(form.tags),
    availability: form.availability,
  }

  if (isGig) {
    return {
      ...payload,
      gigType: form.gigType,
      urgent: Boolean(form.urgent),
      deadline: form.deadline || null,
      budgetType,
      duration: (form.duration || '').trim(),
      portfolio: [],
    }
  }

  return { ...payload, portfolio: parsePortfolio(form.portfolioText) }
}
