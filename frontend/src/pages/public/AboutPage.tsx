import { Link } from 'react-router-dom';
import InfoPage from './InfoPage';
import { SITE } from '../../siteConfig';

export default function AboutPage() {
  return (
    <InfoPage
      kicker="About us"
      title={`About ${SITE.name}`}
      intro="One calm, organised place for everything that happens in a college week."
      description={`Learn what ${SITE.name} is, why it was built, and how students, professors and administrators use it to manage courses, assignments, exams and notices.`}
      path="/about"
      jsonLd={[{ '@context': 'https://schema.org', '@type': 'Organization', name: SITE.institution, url: SITE.institutionWebsite, email: SITE.email, address: SITE.address, description: SITE.description, parentOrganization: { '@type': 'CollegeOrUniversity', name: SITE.affiliation } }]}
    >
      <h2>Our story</h2>
      <p>{SITE.name} supports students and faculty at {SITE.institution}, which is affiliated with {SITE.affiliation}.</p>
      <p>College life is full of moving parts. A student may check one place for course material, another for deadlines, a third for exam dates, and a notice board or group chat for announcements. Professors and administrators often repeat the same information in several places, and small things get missed. A deadline is overlooked, a room change goes unseen, or feedback arrives where nobody looks.</p>
      <p>{SITE.name} was built to remove that friction. It brings courses, assignments, exams, notices, study materials, events and results into a single workspace, with a simple view for each role. The goal is not to add another tool to the pile, but to replace the scattered ones with something clear and dependable.</p>

      <h2>Who built Study Latch</h2>
      <p>{SITE.name} was created by {SITE.creators.join(' and ')} to support the students and faculty community at {SITE.institution}.</p>

      <h2>What {SITE.name} does</h2>
      <h3>For students</h3>
      <ul>
        <li>See every enrolled course with its assignments, deadlines and study materials.</li>
        <li>Submit work by uploading a file or sharing a link, and resubmit until it is graded.</li>
        <li>Check the exam schedule, including date, time and room.</li>
        <li>Read campus notices and register for events.</li>
        <li>Follow grades and feedback as they are published.</li>
      </ul>
      <h3>For professors</h3>
      <ul>
        <li>Post assignments, exams and notices for the courses they teach.</li>
        <li>Share study materials as files or links.</li>
        <li>Review submissions, give grades and write feedback in one place.</li>
        <li>Create events and see which students registered.</li>
      </ul>
      <h3>For administrators</h3>
      <ul>
        <li>Create and manage accounts, and approve new professor registrations.</li>
        <li>Create courses, assign professors and enrol students.</li>
        <li>Keep an overview of activity across the college.</li>
      </ul>

      <h2>Our principles</h2>
      <ul>
        <li><strong>Clarity first.</strong> Every screen should answer one question: what do I need to do next?</li>
        <li><strong>Privacy by default.</strong> We collect only what the platform needs, limit access by role, and never sell personal data.</li>
        <li><strong>Fair access.</strong> Each role gets the tools it needs and nothing more, so data stays with the right people.</li>
        <li><strong>Works everywhere.</strong> The layout adapts to phones, tablets and computers, because students rarely sit at one desk.</li>
        <li><strong>Honest design.</strong> We would rather show a simple, accurate number than a decorative one that means nothing.</li>
      </ul>

      <h2>How we keep your information safe</h2>
      <p>Passwords are hashed and never stored in readable form. Sessions use secure, HttpOnly cookies. Professors cannot see other professors&apos; courses, and students can only see their own submissions and grades. You can read the details in our <Link to="/privacy">Privacy Policy</Link>.</p>

      <h2>Who it is for</h2>
      <p>{SITE.name} is designed for colleges and training institutions of any size that want a lightweight, easy-to-adopt workspace without a long setup. If you can create an account, you can start using it the same day.</p>

      <h2>Get in touch</h2>
      <p>Have a question, a suggestion or a problem? Read the <Link to="/faq">FAQ</Link> or <Link to="/contact">contact us</Link>. Ready to begin? <Link to="/register">Create your account</Link>.</p>
    </InfoPage>
  );
}
