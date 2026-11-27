import { Link } from 'react-router-dom';
import InfoPage from './InfoPage';
import { SITE } from '../../siteConfig';

export default function TermsPage() {
  return (
    <InfoPage
      kicker="Legal"
      title="Terms and Conditions"
      intro={`Last updated ${SITE.updated}. These terms explain the rules for using ${SITE.name} at ${SITE.institution}.`}
      description={`${SITE.institution} Study Latch terms and conditions: account rules, acceptable use, your content, academic integrity, availability and limits of liability.`}
      path="/terms"
    >
      <p>Please read these terms carefully. By creating an account or using {SITE.name}, you agree to them. If you do not agree, please do not use the platform.</p>

      <h2>1. About the service</h2>
      <p>{SITE.name} is the academic workspace for students, professors and administrators at {SITE.institution}, which is affiliated with {SITE.affiliation}. It helps manage courses, assignments, exams, notices, study materials, events and results in support of teaching and learning.</p>

      <h2>2. Accounts</h2>
      <ul>
        <li>You must give accurate information when you register and keep it up to date.</li>
        <li>You are responsible for keeping your password confidential and for everything done through your account.</li>
        <li>Professor accounts need administrator approval before they can be used.</li>
        <li>Administrators may suspend or delete accounts that break these terms or put others at risk.</li>
        <li>Tell us promptly if you think your account has been used without your permission.</li>
      </ul>

      <h2>3. Acceptable use</h2>
      <p>You agree not to:</p>
      <ul>
        <li>try to access another person&apos;s account, data or courses without permission;</li>
        <li>upload malware, or files that are unlawful, abusive, hateful or that infringe others&apos; rights;</li>
        <li>disrupt, overload or attempt to break the security of the platform;</li>
        <li>use automated tools to scrape data or create accounts in bulk;</li>
        <li>impersonate another person or misstate your role.</li>
      </ul>

      <h2>4. Your content</h2>
      <p>You keep ownership of the work and files you submit. By submitting them you allow the platform to store, process and display them to the people who need to see them, such as your professor and administrators, for the purpose of running the service. You promise that you have the right to share what you submit.</p>

      <h2>5. Academic integrity</h2>
      <p>Submit only your own work, or work you are allowed to share. Your college&apos;s academic integrity rules apply to everything you submit through the platform. Professors and administrators may take action under those rules.</p>

      <h2>6. Professors and administrators</h2>
      <p>Staff users must use their access only for legitimate academic and administrative purposes, must keep student information confidential, and must grade and publish information fairly and accurately.</p>

      <h2>7. Availability and changes</h2>
      <p>We work to keep the service available, but we cannot promise it will always be uninterrupted or free of errors. We may change, add or remove features, and may perform maintenance that temporarily limits access.</p>

      <h2>8. Disclaimer and limitation of liability</h2>
      <p>The service is provided &quot;as is&quot; and &quot;as available&quot;. To the fullest extent allowed by law, we are not liable for indirect, incidental or consequential loss, or for loss of data, arising from your use of the platform. Nothing in these terms limits any right you have that cannot be limited by law.</p>

      <h2>9. Ending your use</h2>
      <p>You can stop using the platform at any time. Administrators can deactivate or delete accounts. When an account is deleted, its data is removed as described in the <Link to="/privacy">Privacy Policy</Link>.</p>

      <h2>10. Changes to these terms</h2>
      <p>We may update these terms. The &quot;last updated&quot; date shows the latest version. If you keep using the platform after a change, you accept the updated terms.</p>

      <h2>11. Governing law and contact</h2>
      <p>These terms are governed by the laws that apply where your college operates. Questions? Visit the <Link to="/contact">contact page</Link> or email <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p>
    </InfoPage>
  );
}
