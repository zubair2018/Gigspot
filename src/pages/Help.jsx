import { Link } from 'react-router-dom'
import { SITE } from '../shared/siteInfo'

// Self-service answers: every question answered here is one email you never have to write.
const FAQ = [
  ['Is GigSpot really free?',
    'Yes. Creating an account and profile, posting gigs and applying are free. We may offer optional paid tools for businesses in future, but we will never charge people to register, post a gig or apply.'],
  ['I did not get the verification email.',
    'Check your spam folder first. On the “Verify your email” page you can send it again. You need a verified email to post, apply, message and review.'],
  ['How do I find work?',
    'Complete your profile (district, skills, availability), switch on “List me in the talent directory”, then browse Explore and apply with a short proposal. Tap “I’m available today” on your dashboard to appear on the Available today board.'],
  ['How do I hire someone?',
    'Post a gig, or search the talent directory and use “Message” or “Invite to apply” on any profile. You can hire without posting a gig first.'],
  ['What is the “Available today” board?',
    'A live list of people who said they are free to work today. The status switches itself off at midnight, so it is never out of date.'],
  ['What does the Verified badge mean?',
    'An administrator checked the details the person submitted. Verification will soon be available as a paid option for people and businesses who want extra trust. It does not guarantee quality or safety, so still read reviews.'],
  ['Who can read my messages?',
    'Only you and the person you are talking to. Messages are never public. Administrators look at a conversation only to investigate a report.'],
  ['Someone is asking me to pay to get a job.',
    'Do not pay. Use Report on the gig or person. Gigs that ask workers for fees are blocked automatically, but report anything that slipped through.'],
  ['How do I report or block someone?',
    'Use Report on any gig, service or profile, and Block on a profile or inside a conversation. Blocked people can no longer message you, apply to your gigs or invite you.'],
  ['My gig or service is not visible.',
    'Services by people without a Verified badge wait for a quick review. Gigs go live immediately. Check “My gigs” and “My services” to see the status, and any rejection reason.'],
  ['How do I delete my account or data?',
    'Write to us using the contact details on the Privacy Policy page and we will deal with it.'],
]

export default function Help() {
  return (
    <div className="mk-page">
      <div className="mk-container mk-narrow-lg">
        <h1 className="mk-title">Help centre</h1>
        <p className="mk-muted">Quick answers. Most questions are covered here.</p>

        <div className="mk-faq">
          {FAQ.map(([question, answer]) => (
            <details key={question} className="mk-card">
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>

        <section className="mk-card">
          <h2 className="mk-h2">Still stuck?</h2>
          <p>
            Read the <Link to="/safety">Safety guidelines</Link>, the <Link to="/terms">Terms</Link> and the{' '}
            <Link to="/privacy">Privacy Policy</Link>.
            {SITE.supportEmail && <> Or email us at <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a>.</>}
          </p>
        </section>
      </div>
    </div>
  )
}