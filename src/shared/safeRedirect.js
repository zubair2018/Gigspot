// "Take me back to the page I came from" is a classic attack: a crafted link makes the site send
// people to a different (fake) website after they sign in. This is the ONE function that decides
// whether a return address is safe. Anything doubtful falls back to a normal page of ours.
const DEFAULT_BLOCKED = ['/signin', '/signup', '/forgot-password', '/verify-email']

const currentOrigin = () => (typeof window === 'undefined' ? 'https://gigspot.in' : window.location.origin)

export function safeReturnPath(value, { fallback = '/', origin = currentOrigin(), blocked = DEFAULT_BLOCKED } = {}) {
  if (typeof value !== 'string' || value.length === 0 || value.length > 500) return fallback

  // Tabs, new lines, other control characters and backslashes are used to disguise other websites.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return fallback

  // Must be a path on THIS site: one leading slash, not "//other-site".
  if (!value.startsWith('/') || value.startsWith('//')) return fallback

  let url
  try {
    url = new URL(value, origin)
  } catch {
    return fallback
  }

  if (url.origin !== origin) return fallback
  if (blocked.includes(url.pathname)) return fallback

  // The browser tidies "/.//evil.com" into "//evil.com". Check the cleaned-up result too.
  const cleaned = `${url.pathname}${url.search}${url.hash}`
  if (!/^\/(?![/\\])/.test(cleaned)) return fallback

  return cleaned
}