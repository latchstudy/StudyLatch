import { useState } from 'react';
import { ArrowRight, BookOpen, Bell, CalendarDays, Check, FileText, GraduationCap } from 'lucide-react';
import '../../design-preview.css';

const options = [
  { id: 'a', name: 'A. Modern bright', note: 'White, blue accent, big rounded cards' },
  { id: 'b', name: 'B. Premium dark green', note: 'Deep green, gold accents, serif headline' },
  { id: 'c', name: 'C. Friendly colorful', note: 'Soft gradients, playful shapes' },
];
const feats = [
  [BookOpen, 'Courses in one place', 'Assignments and materials together.'],
  [FileText, 'Easy submissions', 'Upload work and see feedback.'],
  [CalendarDays, 'Exam schedule', 'Never miss a date or room.'],
  [Bell, 'Campus notices', 'Updates reach the right people.'],
] as const;

export default function DesignPreview() {
  const [id, setId] = useState('a');
  return (
    <div className={`dp dp-${id}`}>
      <div className="dp-switch">
        {options.map((o) => (
          <button key={o.id} className={id === o.id ? 'on' : ''} onClick={() => setId(o.id)}>
            <strong>{o.name}</strong><small>{o.note}</small>
          </button>
        ))}
      </div>

      <header className="dp-nav">
        <span className="dp-logo"><GraduationCap size={22} /> Study Latch</span>
        <nav><span>Features</span><span>How it works</span><span>About</span><span>FAQ</span></nav>
        <span className="dp-btn dp-btn-sm">Get started</span>
      </header>

      <section className="dp-hero">
        <div className="dp-hero-copy">
          <span className="dp-pill">Your college, in one place</span>
          <h1>Study Latch<em>Everything college, beautifully organised.</em></h1>
          <p>Courses, assignments, exams and notices together, so you spend less time searching and more time learning.</p>
          <div className="dp-actions"><span className="dp-btn">Create your account <ArrowRight size={18} /></span><span className="dp-btn dp-btn-ghost">Sign in</span></div>
          <ul><li><Check size={16} /> Free for students</li><li><Check size={16} /> Works on every device</li><li><Check size={16} /> Private and secure</li></ul>
        </div>
        <div className="dp-hero-art">
          <div className="dp-shape" />
          <img src="/student-campus.png" alt="Student on campus" />
          <div className="dp-chip dp-chip-1"><CalendarDays size={18} /><div><small>Next deadline</small><b>Due Friday</b></div></div>
          <div className="dp-chip dp-chip-2"><Bell size={18} /><div><small>New notice</small><b>Exam schedule</b></div></div>
        </div>
      </section>

      <section className="dp-section">
        <div className="dp-head"><span className="dp-pill">Features</span><h2>Everything your college week needs</h2></div>
        <div className="dp-grid">
          {feats.map(([Icon, t, d]) => <article key={t} className="dp-card"><span className="dp-ico"><Icon size={22} /></span><h3>{t}</h3><p>{d}</p></article>)}
        </div>
      </section>

      <section className="dp-cta"><h2>Ready to join Study Latch?</h2><p>Create your account today.</p><span className="dp-btn dp-btn-light">Get started <ArrowRight size={18} /></span></section>
    </div>
  );
}