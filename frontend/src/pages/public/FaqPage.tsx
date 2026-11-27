import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import InfoPage from './InfoPage';

const groups: { title: string; items: [string, string][] }[] = [
  { title: 'Getting started', items: [
    ['What is Study Latch?', 'Study Latch is a shared college workspace for courses, assignments, exams, notices, study materials, events and academic progress. Students, professors and administrators each get a view built around their role.'],
    ['Who can use Study Latch?', 'Students, professors and administrators of a college. Students and professors can register themselves. Administrator accounts are created by the platform owner.'],
    ['How do I create an account?', 'Open the Register page, choose Student or Professor, enter your details, then enter the 6-digit code sent to your email. Student accounts work after verification. Professor accounts also need administrator approval.'],
    ['Why is my professor account not active yet?', 'To protect students, new professor accounts must be approved by an administrator. Once approved, you can sign in and start posting assignments, exams and notices.'],
    ['What makes a good password?', 'Use at least 10 characters with at least one letter and one number. A longer phrase that you do not use anywhere else is best.'],
    ['I forgot my password. What should I do?', 'Choose "Forgot password" on the sign-in page and enter your email. If an account exists, we send a reset link that is valid for 30 minutes. Check your spam folder if you do not see it.'],
  ] },
  { title: 'For students', items: [
    ['Why do I not see any courses?', 'Administrators enrol students in courses. If your list is empty, ask your college administrator to enrol you.'],
    ['How do I submit an assignment?', 'Open the assignment, upload your file (up to 4 MB) or paste a link, add optional notes and submit. You can resubmit until the professor grades it.'],
    ['Which file types can I upload?', 'PDF, Word, PowerPoint, Excel, ZIP, text, PNG and JPG files, up to 4 MB each. For larger work, upload it to a cloud drive and paste the share link.'],
    ['Where can I see my grades and feedback?', 'Open the assignment to see the grade and feedback, or visit Results for all graded work with your average.'],
    ['How do I register for an event?', 'Open Sports and Events, choose an event and press Register. You can cancel the registration at any time before the event.'],
  ] },
  { title: 'For professors and administrators', items: [
    ['How do I add an assignment, exam or notice?', 'Open the matching page from your menu and press the create button. Students enrolled in the course see it straight away.'],
    ['How do I grade submitted work?', 'Open Submissions, choose Review on a submission, open the student link or file, then enter a grade and feedback.'],
    ['How do I see who registered for my event?', 'Open Sports and Events and select the number in the Registered column to see the participant list.'],
    ['How do administrators enrol students?', 'Open Courses, choose Enroll on the course and tick the students. Changes are saved immediately.'],
  ] },
  { title: 'Privacy and security', items: [
    ['Is my password safe?', 'Yes. Passwords are hashed before they are saved and are never stored in readable form, not even by administrators.'],
    ['Who can see my submissions?', 'You, the professor of that course, and administrators. Other students cannot see your work.'],
    ['Does Study Latch sell my data?', 'No. We never sell personal data or use it for advertising. Read the Privacy Policy for the full details.'],
    ['Can I use Study Latch on my phone?', 'Yes. The layout adapts to phones, tablets and computers, so you can check deadlines on the go.'],
  ] },
];

export default function FaqPage() {
  const [open, setOpen] = useState('0-0');
  const faqLd = {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: groups.flatMap((g) => g.items).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };
  return (
    <InfoPage
      kicker="FAQ"
      title="Frequently asked questions"
      intro="Clear answers about accounts, assignments, grades, privacy and more."
      description="Answers to common questions about Study Latch: creating an account, submitting assignments, grades, events, passwords, privacy and security."
      path="/faq"
      jsonLd={[faqLd]}
    >
      {groups.map((g, gi) => (
        <div key={g.title} className="ps-faq-group">
          <h2>{g.title}</h2>
          {g.items.map(([q, a], i) => { const k = `${gi}-${i}`; return (
            <div className="ps-faq" key={q}>
              <button onClick={() => setOpen(open === k ? '' : k)} aria-expanded={open === k}>{q}<ChevronDown className={open === k ? 'open' : ''} size={20} /></button>
              {open === k && <p>{a}</p>}
            </div>
          ); })}
        </div>
      ))}
      <p>Still need help? <Link to="/contact">Contact us</Link> and we will get back to you.</p>
    </InfoPage>
  );
}
