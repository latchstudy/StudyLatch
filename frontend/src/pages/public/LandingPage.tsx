import Seo from '../../components/Seo';
import { SITE } from '../../siteConfig';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CalendarDays, Bell, ChartNoAxesColumnIncreasing, FolderKanban, FileText, GraduationCap, UserCog, ShieldCheck, Check, Sparkles } from 'lucide-react';

const features = [
  { icon: BookOpen, title: 'Courses in one place', text: 'Course details, assignments and study materials stay together.' },
  { icon: FileText, title: 'Easy submissions', text: 'Upload your work, add notes, and see grades and feedback.' },
  { icon: CalendarDays, title: 'Exam schedule', text: 'Know every exam date, time and room before it arrives.' },
  { icon: Bell, title: 'Campus notices', text: 'Important announcements reach the right people instantly.' },
  { icon: FolderKanban, title: 'Academic projects', text: 'Join teams, submit project work and receive review.' },
  { icon: ChartNoAxesColumnIncreasing, title: 'Progress and results', text: 'Follow your grades across assignments and courses.' },
];
const roles = [
  { icon: GraduationCap, title: 'Students', points: ['See courses and deadlines', 'Submit work with files', 'Get grades and feedback'] },
  { icon: UserCog, title: 'Professors', points: ['Post assignments and exams', 'Share study materials', 'Review and grade work'] },
  { icon: ShieldCheck, title: 'Administrators', points: ['Manage accounts safely', 'Create and assign courses', 'Enrol students in seconds'] },
];
const steps = [
  ['1', 'Create your account', 'Register as a student or professor in under a minute.'],
  ['2', 'Find your next step', 'Open your dashboard to see courses, deadlines and notices.'],
  ['3', 'Keep work moving', 'Submit, review and follow feedback in one workspace.'],
];
export default function LandingPage() {
  return (
    <>
      <Seo title="Study Latch | College Learning Platform for G.P. Koirala Memorial College" description={SITE.description} path="/" jsonLd={[{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, url: SITE.url || window.location.origin }, { '@context': 'https://schema.org', '@type': 'EducationalOrganization', name: SITE.institution, url: SITE.institutionWebsite, description: SITE.description, email: SITE.email, address: SITE.address, parentOrganization: { '@type': 'CollegeOrUniversity', name: SITE.affiliation } }]} />
      <section className="ps-hero">
        <div className="ps-wrap ps-hero-grid">
          <div className="ps-hero-copy">
            <h1><span className="ps-h1-brand">Study Latch</span><span className="ps-h1-line">Your college life, in one place.</span></h1>
            <p className="ps-college-attribution">For {SITE.institution} · {SITE.affiliation}</p>
            <p>Courses, assignments, exams and campus updates together, so you can spend less time searching and more time learning.</p>
            <div className="ps-hero-actions">
              <Link to="/register" className="ps-btn ps-btn-primary">Create your account <ArrowRight size={18} /></Link>
              <Link to="/login" className="ps-btn ps-btn-ghost">Sign in</Link>
            </div>
            <ul className="ps-hero-points"><li><Check size={16} /> Free for students</li><li><Check size={16} /> Works on every device</li><li><Check size={16} /> Private and secure</li></ul>
          </div>
          <div className="ps-hero-visual">
            <div className="ps-blob" />
            <div className="ps-photo">
              <img src="/student-campus.png" alt="Student carrying books on a college campus" />
              <div className="ps-photo-caption"><span>{SITE.institution}</span><strong>Make room<br />for what’s next.</strong></div>
              <span className="ps-photo-mark" aria-hidden="true"><Sparkles size={20} /></span>
            </div>
          </div>
        </div>
      </section>

      <section className="ps-section" id="features">
        <div className="ps-wrap">
          <div className="ps-head"><span className="ps-kicker">Features</span><h2>Everything your college week needs</h2><p>The everyday pieces of college life, arranged so it is easy to stay on top of them.</p></div>
          <div className="ps-grid-3">{features.map(({ icon: Icon, title, text }) => <article className="ps-card" key={title}><span className="ps-icon"><Icon size={22} /></span><h3>{title}</h3><p>{text}</p></article>)}</div>
        </div>
      </section>

      <section className="ps-section ps-alt">
        <div className="ps-wrap">
          <div className="ps-head"><span className="ps-kicker">For everyone</span><h2>One platform, three roles</h2><p>Each person gets a workspace built around what they do every day.</p></div>
          <div className="ps-grid-3">{roles.map(({ icon: Icon, title, points }) => <article className="ps-role" key={title}><span className="ps-icon ps-icon-dark"><Icon size={22} /></span><h3>{title}</h3><ul>{points.map((p) => <li key={p}><Check size={16} />{p}</li>)}</ul></article>)}</div>
        </div>
      </section>

      <section className="ps-section" id="how-it-works">
        <div className="ps-wrap">
          <div className="ps-head"><span className="ps-kicker">How it works</span><h2>Get started in three simple steps</h2></div>
          <div className="ps-grid-3">{steps.map(([n, t, d]) => <div className="ps-step" key={n}><span>{n}</span><h3>{t}</h3><p>{d}</p></div>)}</div>
        </div>
      </section>

      <section className="ps-wrap ps-cta-wrap">
        <div className="ps-cta"><h2>Ready to join Study Latch?</h2><p>Create your account today and get a clearer start to the semester.</p><Link to="/register" className="ps-btn ps-btn-white">Create your account <ArrowRight size={18} /></Link></div>
      </section>
    </>
  );
}
