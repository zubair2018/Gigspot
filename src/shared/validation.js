import { looksLikeFeeScam } from './safety.js'
import {
  ACCOUNT_FOCUS,
  AVAILABILITY_STATUS,
  BUDGET_TYPE_KEYS,
  CATEGORIES,
  DISTRICT_OPTIONS,
  GIG_TYPE_KEYS,
  PAY_TYPES,
  PROFILE_TYPES,
  REMOTE_LOCATION,
  WORK_MODES,
  subcategoriesFor,
  townsFor,
} from './constants.js'

export function parseTags(value = '') {
  return value
    .split(',')
    .map(tag => tag.trim())
    .filter(Boolean)
    .slice(0, 5)
}

export function parseSkillList(value = '') {
  return value
    .split(',')
    .map(item => item.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 10)
}

export function parsePortfolio(value = '') {
  return value
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .slice(0, 5)
    .map(line => {
      const separator = line.indexOf('|')
      const label = separator < 0 ? '' : line.slice(0, separator).trim()
      const url = (separator < 0 ? line : line.slice(separator + 1)).trim()
      let readableLabel = label

      if (!readableLabel) {
        try {
          readableLabel = new URL(url).hostname
        } catch {
          readableLabel = 'Portfolio link'
        }
      }

      return { label: readableLabel.slice(0, 80), url }
    })
}

export function validatePortfolio(value = '') {
  const links = value.split('\n').map(line => line.trim()).filter(Boolean)

  if (links.length > 5) return 'Add no more than 5 portfolio links.'

  for (const link of links) {
    const separator = link.indexOf('|')
    const label = separator < 0 ? '' : link.slice(0, separator).trim()
    const value = (separator < 0 ? link : link.slice(separator + 1)).trim()

    if (label.length > 80 || value.length > 2048) {
      return 'Portfolio labels must be under 80 characters and links under 2048 characters.'
    }

    try {
      const url = new URL(value)
      if (url.protocol !== 'https:' || url.username || url.password) {
        return 'Portfolio links must use HTTPS and cannot contain login credentials.'
      }
    } catch {
      return 'Enter valid HTTPS portfolio links.'
    }
  }

  return ''
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function isValidDateString(value) {
  if (!DATE_PATTERN.test(value || '')) return false
  const date = new Date(`${value}T00:00:00`)
  return !Number.isNaN(date.getTime())
}

function validateLocationFields(form) {
  if (!DISTRICT_OPTIONS.includes(form.district)) {
    return 'Please choose a district (or Remote / Anywhere).'
  }

  if (form.district !== REMOTE_LOCATION) {
    if (!townsFor(form.district).includes(form.town)) {
      return 'Please choose a town or locality.'
    }
  }

  return ''
}

export function validateListing(form, type = 'job') {
  const titleLabel = type === 'skill' ? 'Service title' : 'Gig title'

  if (!form.title?.trim()) return `${titleLabel} is required.`

  if (form.title.trim().length < 5 || form.title.trim().length > 100) {
    return `${titleLabel} must be between 5 and 100 characters.`
  }

  if (!form.description?.trim()) return 'Description is required.'

  if (form.description.trim().length < 20 || form.description.trim().length > 3000) {
    return 'Description must be between 20 and 3000 characters.'
  }

  if (!CATEGORIES.includes(form.category)) {
    return 'Please select a valid category.'
  }

  if (!subcategoriesFor(form.category).includes(form.subcategory)) {
    return 'Please select what kind of work this is.'
  }

  const locationError = validateLocationFields(form)
  if (locationError) return locationError

  if (!Object.keys(WORK_MODES).includes(form.availability)) {
    return 'Choose a valid work mode.'
  }

  const needsMoney = type === 'skill' || ['fixed', 'hourly'].includes(form.budgetType)

  if (type === 'job' && !BUDGET_TYPE_KEYS.includes(form.budgetType)) {
    return 'Choose how this gig is paid.'
  }

  if (needsMoney) {
    if (form.budgetType !== 'hourly' && !PAY_TYPES.includes(form.payType)) {
      return 'Please select a valid rate unit.'
    }

    if (form.payMin === '' || form.payMax === '') {
      return type === 'skill' ? 'Rate range is required.' : 'Budget range is required.'
    }

    const minimumPay = Number(form.payMin)
    const maximumPay = Number(form.payMax)

    if (Number.isNaN(minimumPay) || Number.isNaN(maximumPay) || minimumPay < 0 || maximumPay < 0) {
      return 'Enter valid non-negative pay values.'
    }

    if (minimumPay > maximumPay) {
      return 'Minimum pay cannot be greater than maximum pay.'
    }

    if (maximumPay > 1000000000) {
      return 'Pay values must be less than ₹1,000,000,000.'
    }
  }

  if (type === 'job' && looksLikeFeeScam(`${form.title} ${form.description}`)) {
    return 'Gigs that ask workers to pay a fee or deposit are not allowed on GigSpot.'
  }

  if (type === 'job') {
    if (!GIG_TYPE_KEYS.includes(form.gigType)) {
      return 'Please choose the type of gig.'
    }

    if (form.deadline && !isValidDateString(form.deadline)) {
      return 'Enter a valid date.'
    }

    if ((form.duration || '').length > 40) {
      return 'Duration must be 40 characters or fewer (for example: 2 days).'
    }
  }

  if (type === 'skill') {
    const portfolioError = validatePortfolio(form.portfolioText || '')
    if (portfolioError) return portfolioError
  }

  return ''
}

export function validateProfile(form) {
  const name = form.name?.trim() || ''

  if (name.length < 2 || name.length > 60) return 'Name must be between 2 and 60 characters.'
  if ((form.headline || '').length > 80) return 'Headline must be 80 characters or fewer.'
  if ((form.bio || '').length > 600) return 'About you must be 600 characters or fewer.'

  if (!Object.keys(PROFILE_TYPES).includes(form.profileType)) return 'Choose individual or business.'
  if (form.profileType === 'business') {
    const businessName = form.businessName?.trim() || ''
    if (businessName.length < 2 || businessName.length > 80) {
      return 'Business name must be between 2 and 80 characters.'
    }
  }

  const locationError = validateLocationFields(form)
  if (locationError) return locationError

  if (!Object.keys(AVAILABILITY_STATUS).includes(form.availabilityStatus)) {
    return 'Choose your availability.'
  }
  if (!Object.keys(ACCOUNT_FOCUS).includes(form.accountFocus)) {
    return 'Tell us whether you want to work, hire or both.'
  }
  if (!Object.keys(WORK_MODES).includes(form.workMode)) return 'Choose a work mode.'

  const skills = parseSkillList(form.skillsText || '')
  if (skills.length > 10) return 'Add no more than 10 skills.'

  const portfolioError = validatePortfolio(form.portfolioText || '')
  if (portfolioError) return portfolioError

  return ''
}

export function validateApplication(form) {
  const proposal = form.proposal?.trim() || ''

  if (proposal.length < 20 || proposal.length > 1000) {
    return 'Your proposal must be between 20 and 1000 characters.'
  }

  if (form.expectedPrice === '' || form.expectedPrice == null) {
    return 'Enter the price you expect for this gig.'
  }

  const price = Number(form.expectedPrice)
  if (Number.isNaN(price) || price < 0 || price > 1000000000) {
    return 'Enter a valid expected price.'
  }

  if ((form.availabilityNote || '').length > 200) {
    return 'Availability note must be 200 characters or fewer.'
  }

  return ''
}

export function validateReview(form) {
  const rating = Number(form.rating)
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return 'Choose a rating from 1 to 5 stars.'
  if ((form.comment || '').trim().length > 600) return 'Keep your review under 600 characters.'
  return ''
}

export function validateReport(form) {
  if (!form.reason) return 'Choose a reason for your report.'
  if ((form.details || '').length > 600) return 'Details must be 600 characters or fewer.'
  return ''
}

export function validateInvite(form) {
  const message = (form.message || '').trim()
  if (message.length < 10 || message.length > 600) return 'Write a short message (10 to 600 characters).'
  return ''
}