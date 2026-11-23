# Gigspot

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
| `chats/{id}/messages` | Private conversations (participants only). |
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

Open `/admin` while signed in. It also handles verification requests and safety reports. To become an admin: Firebase Console → Firestore → create collection `admins` → add a document whose **ID is your UID** (shown on the access-denied screen). Refresh.