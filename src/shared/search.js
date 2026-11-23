import { normalizeCategory } from './constants.js'

export function normalizeSearchText(value = '') {
  return String(value).trim().toLowerCase().replace(/\s+/g, ' ')
}

// filters: query, category, subcategory, district, gigType, workMode,
//          budgetMax (number|''), urgentOnly (bool), location (free text, legacy)
export function matchesListingSearch(listing, filters = {}) {
  const query = normalizeSearchText(filters.query)
  const location = normalizeSearchText(filters.location)

  if (filters.category && filters.category !== 'All') {
    if (normalizeCategory(listing.category) !== filters.category) return false
  }

  if (filters.subcategory && filters.subcategory !== 'All' && listing.subcategory !== filters.subcategory) {
    return false
  }

  if (filters.district && filters.district !== 'All') {
    const sameDistrict = listing.district === filters.district
    // Remote work is relevant everywhere.
    const remote = listing.availability === 'remote' || listing.district === 'Remote / Anywhere'
    if (!sameDistrict && !(filters.includeRemote && remote)) return false
  }

  if (filters.gigType && filters.gigType !== 'All' && listing.gigType !== filters.gigType) {
    return false
  }

  if (filters.workMode && filters.workMode !== 'All' && listing.availability !== filters.workMode) {
    return false
  }

  if (filters.budgetMax !== '' && filters.budgetMax != null && !Number.isNaN(Number(filters.budgetMax))) {
    if (Number(listing.payMin || 0) > Number(filters.budgetMax)) return false
  }

  if (filters.urgentOnly && !listing.urgent) return false

  if (location && !normalizeSearchText(listing.location).includes(location)) {
    return false
  }

  if (!query) return true

  const text = normalizeSearchText([
    listing.title,
    listing.description,
    listing.category,
    listing.subcategory,
    listing.location,
    listing.district,
    listing.town,
    listing.postedBy?.name,
    ...(listing.tags || []),
  ].filter(Boolean).join(' '))

  return query.split(' ').every(term => text.includes(term))
}

export function sortListings(items, sort) {
  return [...items].sort((first, second) => {
    if (sort === 'price-low') {
      return Number(first.payMin || 0) - Number(second.payMin || 0)
    }

    if (sort === 'price-high') {
      return Number(second.payMax || 0) - Number(first.payMax || 0)
    }

    if (sort === 'urgent') {
      const urgency = Number(Boolean(second.urgent)) - Number(Boolean(first.urgent))
      if (urgency) return urgency
    }

    const firstTime = first.createdAt?.toMillis?.() || first.publishedAt?.toMillis?.() || 0
    const secondTime = second.createdAt?.toMillis?.() || second.publishedAt?.toMillis?.() || 0
    return secondTime - firstTime
  })
}

// Talent (profiles) search
export function matchesProfileSearch(profile, filters = {}) {
  const query = normalizeSearchText(filters.query)

  if (filters.district && filters.district !== 'All' && profile.district !== filters.district) {
    return false
  }

  if (filters.availability && filters.availability !== 'All' && profile.availabilityStatus !== filters.availability) {
    return false
  }

  if (filters.workMode && filters.workMode !== 'All' && profile.workMode !== filters.workMode) {
    return false
  }

  if (!query) return true

  const text = normalizeSearchText([
    profile.name,
    profile.headline,
    profile.bio,
    profile.businessName,
    profile.district,
    profile.town,
    ...(profile.skills || []),
  ].filter(Boolean).join(' '))

  return query.split(' ').every(term => text.includes(term))
}

// Location + skill based matching for "Recommended for you".
// Score: same district +4, each shared skill/keyword +2, same work mode +1, urgent +0.5.
export function recommendGigs(gigs, profile, count = 6) {
  if (!profile) return []

  const skills = (profile.skills || []).map(normalizeSearchText).filter(Boolean)

  return gigs
    .map(gig => {
      let score = 0
      if (profile.district && gig.district === profile.district) score += 4
      if (gig.district === 'Remote / Anywhere' && profile.workMode !== 'onsite') score += 1.5

      const text = normalizeSearchText([gig.title, gig.subcategory, ...(gig.tags || [])].filter(Boolean).join(' '))
      skills.forEach(skill => {
        if (skill && text.includes(skill)) score += 2
      })

      if (profile.workMode && gig.availability === profile.workMode) score += 1
      if (gig.urgent) score += 0.5

      return { gig, score }
    })
    .filter(item => item.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map(item => item.gig)
}