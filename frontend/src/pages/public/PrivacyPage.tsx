import { Link } from 'react-router-dom';
import InfoPage from './InfoPage';
import { SITE } from '../../siteConfig';

export default function PrivacyPage() {
  return (
    <InfoPage
      kicker="Legal"
      title="Privacy Policy"
      intro={`Last updated ${SITE.updated}. This policy explains how ${SITE.name} handles information for the ${SITE.institution} community.`}
      description={`${SITE.institution} privacy policy for the Study Latch academic workspace: personal information, use, protection, cookies, third-party services and your choices.`}
      path="/privacy"
    >
      <p>Your privacy matters. This policy describes how the {SITE.name} workspace handles personal information for students, professors and administrators at {SITE.institution}, affiliated with {SITE.affiliation}. Contact us at <a href={`mailto:${SITE.email}`}>{SITE.email}</a> about a privacy request.</p>

      <h2>1. Information we collect</h2>
      <h3>Information you give us</h3>
      <ul>
        <li><strong>Account details:</strong> your name, email address, chosen role and password. The password is stored only as a hash.</li>
        <li><strong>Email verification:</strong> your email address and a short-lived verification code used to confirm a new account.</li>
        <li><strong>Profile details:</strong> optional information such as program, semester, department and designation.</li>
        <li><strong>Academic content:</strong> submissions, notes, links and files you upload, plus grades and feedback you receive.</li>
        <li><strong>Messages and posts:</strong> notices, events and study materials that professors and administrators publish.</li>
      </ul>
      <h3>Information collected automatically</h3>
      <ul>
        <li>A session cookie that keeps you signed in.</li>
        <li>Basic request information (such as IP address and time) used for security and to limit repeated sign-in attempts.</li>
      </ul>

      <h2>2. How we use information</h2>
      <ul>
        <li>To create and run your account and show you the right courses, deadlines and notices.</li>
        <li>To let professors review work and give grades and feedback.</li>
        <li>To send essential emails, such as password reset links.</li>
        <li>To protect the platform from misuse, fraud and unauthorised access.</li>
        <li>To maintain and improve the service.</li>
      </ul>
      <p>We do not sell personal information and we do not use it for advertising.</p>

      <h2>3. Who can see your information</h2>
      <ul>
        <li><strong>Students:</strong> your own profile, submissions, grades and feedback.</li>
        <li><strong>Professors:</strong> submissions and grades for the courses they teach, and the list of students enrolled in those courses.</li>
        <li><strong>Administrators:</strong> account details and academic records needed to manage the platform.</li>
        <li><strong>Everyone signed in:</strong> notices and events that are published for the college.</li>
      </ul>

      <h2>4. Cookies</h2>
      <p>We use one essential cookie to keep you signed in. It is marked HttpOnly (scripts cannot read it) and expires after seven days or when you sign out. In production it is also marked Secure. We do not use advertising or cross-site tracking cookies.</p>

      <h2>5. Third-party services</h2>
      <ul>
        <li><strong>Cloudinary</strong> stores files you upload, such as assignment submissions and study materials.</li>
        <li><strong>Resend</strong> delivers account verification codes and password reset emails.</li>
      </ul>
      <p>These providers process data only to provide their service to us and have their own privacy terms.</p>

      <h2>6. Security</h2>
      <p>We protect information with hashed passwords, role-based access control, HttpOnly cookies, request size limits and rate limiting on sign-in. No online service is perfectly secure, so choose a strong, unique password and sign out on shared devices.</p>

      <h2>7. Data retention</h2>
      <p>We keep your information while your account is active and as long as the college needs academic records. When an account is deleted, its profile, enrolments and submissions are removed from the platform. Backups may keep copies for a limited time.</p>

      <h2>8. Your choices and rights</h2>
      <ul>
        <li>You can update your name and profile details from your Profile page.</li>
        <li>You can change your password at any time.</li>
        <li>You can ask to access, correct or delete your information by <Link to="/contact">contacting us</Link> from your registered email.</li>
      </ul>

      <h2>9. Children</h2>
      <p>{SITE.name} is intended for college students and staff. If you believe a minor has registered without proper permission, please contact us so we can review the account.</p>

      <h2>10. Changes to this policy</h2>
      <p>We may update this policy from time to time. The &quot;last updated&quot; date at the top shows the latest version. Significant changes will be announced on the platform.</p>

      <h2>11. Contact</h2>
      <p>Questions about privacy? Write to <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or visit the <Link to="/contact">contact page</Link>. See also our <Link to="/terms">Terms and Conditions</Link>.</p>
    </InfoPage>
  );
}
