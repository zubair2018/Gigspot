import { Link } from 'react-router-dom'
import { SITE } from '../shared/siteInfo'

// Starter texts. These are plain, simple drafts for the early free stage of the site, not legal advice.
// Replace them with proper documents once gigspot.in becomes a real business.
// Set your email addresses in src/shared/siteInfo.js.
const SUPPORT = SITE.supportEmail || 'our support team'
const UPDATED = 'November 2026'

const PAGES = {
  terms: {
    title: 'Terms of Use',
    intro: 'By creating an account or using Gigspot you agree to these terms.',
    sections: [
      ['What Gigspot is', 'Gigspot is a free marketplace that connects people who want work with people and businesses who want to hire, mainly across Jammu & Kashmir. We provide the platform. We are not an employer, agency or party to any agreement between users, and we do not guarantee any gig, payment or outcome.'],
      ['Free to use', 'Registration, profiles, posting gigs and applying are free. We may introduce optional paid features for businesses in the future. We will not charge people to register, create a profile, post a gig or apply, and we will announce any change before it happens.'],
      ['Your account', 'Provide accurate information, keep your password private and verify your email. One person, one account: you can both hire and work from the same account. You are responsible for activity on your account.'],
      ['Gigs and services you post', 'Describe work honestly, including whether it is paid or unpaid. Do not post anything illegal, misleading, discriminatory, sexual, or that asks workers to pay you money to get work. Do not post duplicate listings. We may review, hide or remove listings and accounts that break these rules.'],
      ['Agreements and payment', 'Users agree work, price and timing between themselves. Gigspot does not process or hold payments in this version. Be careful about paying money in advance, and read our Safety guidelines.'],
      ['Reviews', 'You may review someone only after a gig you did together is marked complete. Reviews must be honest and respectful. We may remove reviews that are abusive, fake or off-topic.'],
      ['Verification', 'A “Verified” badge means an administrator checked the information you submitted. It is not a guarantee of quality, safety or legal compliance.'],
      ['Reporting and enforcement', 'You can report listings or people. We may warn, restrict or ban accounts, and remove content, at our discretion and to protect users.'],
      ['Liability', 'Gigspot is provided “as is”. To the extent permitted by law, we are not liable for losses arising from dealings between users. Nothing here limits rights you have under applicable law.'],
      ['Changes and contact', `We may update these terms; the date below shows the latest version. Questions: ${SUPPORT}.`],
    ],
  },

  privacy: {
    title: 'Privacy Policy',
    intro: 'This explains what information Gigspot collects and how it is used.',
    sections: [
      ['What we collect', 'Account details (name, email, sign-in method, profile photo from Google if you use it); the profile you choose to create (headline, bio, district, skills, portfolio links, availability); gigs, services, applications, messages, reviews and reports you create; and basic usage data such as listing views.'],
      ['Passwords', 'Passwords are handled by Firebase Authentication and stored only as salted hashes. Gigspot staff cannot see your password.'],
      ['What is public', 'Your public profile is visible only if you switch on “List me in the talent directory”. Gigs and services you publish, and reviews written about you, are public. Your email address is never shown publicly. Applications and messages are visible only to the people involved (and to administrators when needed for safety or to resolve a report).'],
      ['How we use information', 'To run the marketplace, match people with opportunities, show notifications, prevent spam and fraud, moderate content, and improve Gigspot.'],
      ['Who we share it with', 'We do not sell your personal information. We use Google Firebase to host the database and sign-in, and a hosting provider to serve the website. We may disclose information if required by law or to protect users.'],
      ['Your choices', `You can edit or delete your profile, switch directory listing off, block people, and close or delete your listings. To delete your account or request your data, write to ${SITE.grievanceEmail || SUPPORT}.`],
      ['Children', 'Gigspot is intended for people aged 18 and over. Students under 18 should use it only with a parent or guardian and must not share personal contact details with strangers.'],
      ['Changes and contact', `We will update this page when practices change. Questions: ${SUPPORT}.`],
    ],
  },

  safety: {
    title: 'Safety Guidelines',
    intro: 'Most people on Gigspot are genuine. These habits keep you safer.',
    sections: [
      ['Never pay to get work', 'A real client does not charge you a “registration”, “security” or “training” fee. If someone asks for money before work starts, report them.'],
      ['Be careful with advance payments', 'If you are the client, agree what is paid and when. For new people, start with a small paid task before a large project. If you are the worker, agree the price in chat before starting.'],
      ['Meet safely', 'For on-site gigs, tell a friend or family member where you are going, meet in public or well-known places first, and avoid sharing your home address until you trust the person. Students and anyone under 18 should always involve a parent or guardian.'],
      ['Keep conversations on Gigspot first', 'Chat inside Gigspot while you are getting to know someone, so there is a record. Be cautious with links, files and requests to move to another app.'],
      ['Protect your information', 'Do not share bank PINs, OTPs, passwords or ID documents in chat. Gigspot staff will never ask for them.'],
      ['Check profiles and reviews', 'Look at portfolio links, reviews from completed gigs and the Verified badge. A badge shows we checked submitted details, not that the person is guaranteed safe.'],
      ['Unpaid gigs', 'Unpaid gigs are labelled. Be clear what you get in return (experience, certificate, meals) and do not accept unpaid work that should be paid.'],
      ['Report and block', 'Use “Report” on any listing or profile that looks wrong, and “Block” to stop someone from contacting you. We review reports and act on them.'],
    ],
  },
}

export default function Legal({ page }) {
  const content = PAGES[page] || PAGES.terms
  const hasContact = SITE.supportEmail || SITE.grievanceEmail

  return (
    <div className="mk-page">
      <div className="mk-container mk-narrow-lg">
        <nav className="mk-tabs" aria-label="Legal pages">
          <Link className={page === 'terms' ? 'active' : ''} to="/terms">Terms</Link>
          <Link className={page === 'privacy' ? 'active' : ''} to="/privacy">Privacy</Link>
          <Link className={page === 'safety' ? 'active' : ''} to="/safety">Safety</Link>
        </nav>

        <article className="mk-card mk-legal">
          <h1 className="mk-title">{content.title}</h1>
          <p className="mk-muted">Last updated {UPDATED}</p>
          <p>{content.intro}</p>

          {content.sections.map(([heading, text]) => (
            <section key={heading}>
              <h2 className="mk-h2">{heading}</h2>
              <p>{text}</p>
            </section>
          ))}

          {hasContact && (
            <section>
              <h2 className="mk-h2">Contact</h2>
              {SITE.supportEmail && <p>Support: <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a></p>}
              {SITE.grievanceEmail && <p>Complaints and data requests: <a href={`mailto:${SITE.grievanceEmail}`}>{SITE.grievanceEmail}</a></p>}
            </section>
          )}
        </article>
      </div>
    </div>
  )
}