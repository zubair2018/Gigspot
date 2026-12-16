# gigspot.in

Free-first marketplace: clients post hiring requests, freelancers publish services, contact happens in private chat.

## Run

```bash
npm install
npm run dev        # local
npm run build      # production build -> dist/
npm test
```

Firebase config comes from `.env` (`VITE_FIREBASE_*`). Never commit `.env` or any service-account key.

## Deploy Firebase rules + indexes (required after every change to these files)

```bash
firebase deploy --only firestore:rules,firestore:indexes
firebase deploy --only hosting
```

No Cloud Functions are used, so the free Spark plan is enough.

## Data

| Collection | Purpose |
| --- | --- |
| `users/{uid}` | Private account record: name, email, sign-in method, ban flag. **No passwords** (Firebase Authentication stores salted hashes). Sub-collections: `blocked/` (people this user blocked), `meta/limits` (anti-spam marker), `savedListings/`. |
| `profiles/{uid}` | Public profile (one per person, works for hiring AND working): headline, bio, district/town, skills, portfolio, availability, individual/business, verification status. |
| `jobs` | **Gigs**: budget type (fixed / hourly / negotiable / unpaid), gig type, deadline, duration, urgent flag, applicants counter. Live instantly. |
| `skills` | **Services** offered by people. Reviewed by an admin unless auto-approve is on. |
| `applications/{gigId_uid}` | One application per person per gig: pending -> shortlisted -> accepted -> completed (or rejected / withdrawn). |
| `reviews/{applicationId_reviewerUid}` | Public reviews, writable only by the two people on a **completed** gig. |
| `invitations/{from_to_gig}` | QuickHire invitations (a gig is optional). Chat opens once accepted. |
| `notifications` | In-app notifications, each tied to a real application or invitation. |
| `reports/{reporter_type_target}` | Safety reports, read by admins. |
| `chats/{id}/messages` | Private conversations (participants only). The chat document also stores `lastMessageSender` and `lastRead.{uid}` for unread tracking. |
| `siteSettings/main` | Announcement banner, auto-approve switch. |
| `admins/{uid}` | Marks an administrator (create by hand in the Firebase Console). |
| `adminPrefs/{uid}`, `adminAudit` | Admin dashboard preferences and the append-only action log. |

### Safety rules that are enforced by `firestore.rules` (not just hidden buttons)
- Only the owner edits a gig; only the owner decides on applicants.
- Only verified-email, non-banned users can post, apply, message, review, report or invite.
- A review needs a completed application between the two reviewers, one review each.
- Verification can be *requested* by the owner but only an admin can grant it.
- New listings are rate-limited (30 s) and exact duplicates of your own listings are refused.
- The public "applicants" number can only go up by one, together with a real new application.
- A blocked user cannot apply to, invite or start a chat with the person who blocked them.

### Known limits (planned for later)
- Hire/complete steps are validated by security rules, not by a server. For money-related
  flows or stronger guarantees, move them to Cloud Functions (needs the Blaze plan).
- Email notifications need Cloud Functions or the Firebase "Trigger Email" extension. Only in-app notifications exist today.
- Profile photos use the Google photo; uploads need Firebase Storage (Blaze plan).
- Internships / entry-level gigs are planned for a later phase.

## Admin dashboard

Open the admin address while signed in. It is **not** `/admin`: the default is `/gs-console-4x9q`, and you should set your own secret one with the `VITE_ADMIN_PATH` environment variable in Vercel (letters, numbers, `-`, `_`; 4 to 60 characters), then redeploy. Hiding the address only avoids casual visitors; the real protection is `firestore.rules`. It also handles verification requests and safety reports. To become an admin: Firebase Console → Firestore → create collection `admins` → add a document whose **ID is your UID** (shown on the access-denied screen). Refresh.

## Security

**How it is protected.** Security lives in `firestore.rules`, not in React: hiding a button protects nothing.
Ownership, eligibility, field whitelists, money limits, status transitions, rate limits and query-size limits are all enforced there.
Admin access is an `admins/{uid}` document that can only be created by hand in the Firebase Console.

Do these once, in the consoles (they cannot be done from code):

1. **Restrict the Firebase API key** (Google Cloud Console → APIs & Services → Credentials → the "Browser key"):
   *Application restrictions* → Websites: `https://YOUR-DOMAIN/*`, `https://YOUR-PROJECT.firebaseapp.com/*`, `http://localhost:5173/*`.
   *API restrictions* → Identity Toolkit API, Token Service API, Cloud Firestore API, Firebase Installations API (+ Firebase App Check API).
   The key is public by design; restriction stops other websites from using it.
2. **Turn on App Check**: Firebase Console → App Check → register the web app with reCAPTCHA v3, put the site key in
   `VITE_RECAPTCHA_SITE_KEY` (Vercel → Environment Variables), deploy, check traffic is verified, THEN click *Enforce* for Firestore and Authentication.
3. **Authentication → Settings**: enable *Email enumeration protection*; set *User account linking* to link accounts with the same email;
   enable a password policy if offered (the sign-up form already requires 10+ characters with letters and numbers).
4. **Budget alerts** (Google Cloud → Billing) and watch Firestore usage so abuse shows up early.
5. **Rotate** any service-account key that ever left your computer, and never commit `.env` or key files.
6. **Security headers** are set in `vercel.json`. The Content-Security-Policy is in *report-only* mode: open the live site with DevTools → Console,
   use sign-in / Google sign-in / every page, and fix any "Content Security Policy" warnings. Then rename the header to `Content-Security-Policy`.
7. Run `npm audit` now and then; update dependencies (`npm update`), but avoid `npm audit fix --force`.

**Before adding payments**, design them so none of this is possible: all money logic on a server (Cloud Function / serverless
function with the Firebase Admin SDK); price and quantity calculated on the server from stored data (never trusted from the browser);
quantity must be a whole number from 1 to a sane maximum; verify the payment provider's webhook signature; use the provider's payment
id as the document id and process it inside a transaction so it can be redeemed only once; coupons as single-use with a server-side
counter; money stored as integer paise; clients can never write to orders, payments or entitlements (the rules already refuse all writes to `payments`).

## Legal

`src/pages/Legal.jsx` holds simple starter texts (Terms, Privacy, Safety) suitable for the early free stage. They are not legal advice.
Replace them with proper documents when gigspot.in becomes a real business.
Put your support and grievance email addresses in `src/shared/siteInfo.js` (leave one empty and that line is not shown).

## Chat

- One live inbox listener (`MessagesContext`) feeds every unread signal: red badge on *Messages* (menu and bottom bar),
  a banner on every page, the `(2)` in the browser tab title, bold rows in the inbox and "Seen" ticks in a conversation.
- Conversations start from: applying to a gig, a service listing, the **Message** button on any listed profile, or an accepted QuickHire invitation.
- Only the two people in a conversation can read it (enforced by `firestore.rules`). Blocking also stops messages inside an existing chat.
- Unread state is stored per person in `chats/{id}.lastRead.{uid}`; you can only ever write your own marker.
- Not included yet: push/email alerts while the site is closed (needs Cloud Functions / FCM), attachments, typing indicators.

## Running GigSpot with a very small team

What is already automatic:
- Fee-scam gigs ("registration fee", "security deposit"...) are refused by the rules, so a moderator never sees them.
- Services from **Verified** members publish instantly; only unverified members wait for review. Verification therefore shrinks your queue as you grow.
- Duplicate listings, spam bursts (30 s limit), inflated counters and fake reviews are blocked by the rules.
- Reports, verification requests and pending services are three queues in the admin console with bulk actions, CSV export and an audit log.
- The Help centre (`/help`), Safety guidelines and in-app Report/Block answer most questions without you.
- Notifications delete themselves: in Firestore → **TTL** add a policy for collection group `notifications`, field `expireAt`.
- Hosting and database scale by themselves (Vercel CDN, Firestore). There are no servers to run.

Suggested routine: 15 minutes a day: Reports → Verification → Services queue. Weekly: Activity log and the numbers on the Overview.

Hire or automate next when: reports exceed ~50 a week (part-time moderator), you want email alerts for messages and applicants
(Cloud Functions + the Blaze plan, with budget alerts), or you introduce payments (server-side only; see Security).

## Admin console

Open it at your secret address (see **Admin console** above). Press `/` anywhere to search.

| Section | What you can do |
| --- | --- |
| Overview | Needs-attention alerts, growth cards with trends, daily activity chart, signup-to-completed-gig funnel, demand vs supply by district, marketplace health, review queue, live feed of every move |
| Services / Gigs | Approve, reject, suspend, restore, feature, delete, edit wording, bulk actions, CSV export |
| Reports / Verification | Handle safety reports (suspend a listing or ban its owner) and verification requests |
| Users / Talent profiles | Ban, notes, password-reset email, full activity counts, grant or remove the Verified badge, hide from the directory |
| Applications / Reviews / Invitations | Read-only view of every application and invitation, and removal of abusive reviews |
| Activity log | Every admin action, permanent, searchable, filterable, exportable |
| Team & launch | Your launch checklist, the admin team, shortcuts to Firebase / Vercel / API key, document counts |
| Site settings | Announcement banner, auto-approve services, accept verification requests (off until verification becomes a paid feature) |

Private chats are deliberately **not** visible to administrators.