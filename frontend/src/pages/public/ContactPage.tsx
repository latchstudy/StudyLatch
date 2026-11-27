import { Mail, Clock3, LifeBuoy, MapPin, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import InfoPage from './InfoPage';
import { SITE } from '../../siteConfig';

export default function ContactPage() {
  return (
    <InfoPage
      kicker="Contact"
      title="Contact us"
      intro={`Contact ${SITE.institution} about account access, enrolment, or a technical issue with ${SITE.name}.`}
      description={`Contact ${SITE.institution}, affiliated with ${SITE.affiliation}, for help with accounts, access, enrolment or technical problems.`}
      path="/contact"
      jsonLd={[{ '@context': 'https://schema.org', '@type': 'ContactPage', name: `Contact ${SITE.institution}`, url: (SITE.url || window.location.origin) + '/contact' }]}
    >
      <div className="ps-contact">
        <div><span><Mail /></span><h3>Email support</h3><p><a href={`mailto:${SITE.email}`}>{SITE.email}</a></p></div>
        <div><span><MapPin /></span><h3>Campus</h3><p>{SITE.address}</p></div>
        <div><span><ExternalLink /></span><h3>College website</h3><p><a href={SITE.institutionWebsite} target="_blank" rel="noreferrer">gpkmc.edu.np</a></p></div>
        <div><span><Clock3 /></span><h3>Response time</h3><p>We aim to reply within two working days.</p></div>
        <div><span><LifeBuoy /></span><h3>Quick answers</h3><p>Many questions are answered in the <Link to="/faq">FAQ</Link>.</p></div>
      </div>

      <p>{SITE.institution} is affiliated with {SITE.affiliation}.</p>

      <h2>Who to contact for what</h2>
      <h3>Course enrolment</h3>
      <p>Enrolment is managed by your college administrator. If you cannot see a course you should be in, ask them to enrol you.</p>
      <h3>Professor account approval</h3>
      <p>New professor accounts are approved by an administrator. If you registered as a professor and cannot sign in yet, please contact your administrator.</p>
      <h3>Password problems</h3>
      <p>Use <Link to="/forgot-password">Forgot password</Link> first. If the email does not arrive within a few minutes, check your spam folder, then write to us.</p>
      <h3>Technical problems</h3>
      <p>If something is broken, email us and include: the page you were on, what you clicked, what you expected, what happened instead, and a screenshot if possible. Do not send your password.</p>
      <h3>Privacy requests</h3>
      <p>To ask for a correction or deletion of your information, write to us from your registered email address. See the <Link to="/privacy">Privacy Policy</Link> for details.</p>

      <h2>Before you write</h2>
      <ul>
        <li>Check the <Link to="/faq">FAQ</Link> for a fast answer.</li>
        <li>Use the email address you registered with, so we can find your account.</li>
        <li>Never share your password with anyone, including us.</li>
      </ul>
    </InfoPage>
  );
}
