
const SITE_URL = 'https://gigspot.in'

let base = typeof document === 'undefined' ? '' : document.title
let unread = 0

function render() {
  if (typeof document === 'undefined') return
  document.title = unread > 0 ? `(${unread}) ${base}` : base
}

function setMeta(attribute, key, content) {
  let tag = document.head.querySelector(
    `meta[${attribute}="${key}"]`
  )

  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attribute, key)
    document.head.appendChild(tag)
  }

  tag.setAttribute('content', content)
}

function setCanonical(pathname) {
  let link = document.head.querySelector(
    'link[rel="canonical"]'
  )

  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', 'canonical')
    document.head.appendChild(link)
  }

  link.setAttribute(
    'href',
    `${SITE_URL}${pathname === '/' ? '/' : pathname}`
  )
}

export function setUnreadCount(count) {
  unread = count
  render()
}

export function applyMeta({ title, description, noindex }, pathname = '/') {
  base = title
  render()

  if (typeof document === 'undefined') return

  if (description) {
    setMeta('name', 'description', description)
    setMeta('property', 'og:description', description)
  }

  setMeta(
    'name',
    'robots',
    noindex ? 'noindex, nofollow' : 'index, follow'
  )

  setMeta('property', 'og:title', title)
  setMeta('property', 'og:type', 'website')
  setMeta('property', 'og:site_name', 'GigSpot')
  setMeta('property', 'og:url', `${SITE_URL}${pathname}`)

  setCanonical(pathname)
}
