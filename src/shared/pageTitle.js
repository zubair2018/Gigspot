// One place that owns the browser tab title and the <meta> tags.
// The unread-message count "(2)" is added on top of whatever page title is current.
let base = typeof document === 'undefined' ? '' : document.title
let unread = 0

function render() {
  if (typeof document === 'undefined') return
  document.title = unread > 0 ? `(${unread}) ${base}` : base
}

function setTag(name, content) {
  let tag = document.head.querySelector(`meta[name="${name}"]`)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute('name', name)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

export function setUnreadCount(count) {
  unread = count
  render()
}

export function applyMeta({ title, description, noindex }) {
  base = title
  render()
  if (typeof document === 'undefined') return
  if (description) setTag('description', description)
  setTag('robots', noindex ? 'noindex, nofollow' : 'index, follow')
}