// Where the admin console lives. It is NOT /admin, so scanners and curious visitors do not find it.
// Set your own secret address in Vercel → Settings → Environment Variables:
//   VITE_ADMIN_PATH = something-only-you-know     (letters, numbers, - and _ ; 4 to 60 characters)
// This hides the page. The real protection is still firestore.rules: only people with an
// admins/{uid} document can read or change anything, whatever address they type.
const configured = String(import.meta.env?.VITE_ADMIN_PATH || '').trim().replace(/^\/+|\/+$/g, '')

const safe = /^[A-Za-z0-9_-]{4,60}$/.test(configured) ? configured : 'gs-console-4x9q'

export const ADMIN_PATH = `/${safe}`