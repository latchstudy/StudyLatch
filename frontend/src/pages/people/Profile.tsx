import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, Globe, Link2, Code, GraduationCap,
  BriefcaseBusiness, BookOpen, Clock, Award, MapPin,
  ExternalLink, UserRound, RefreshCw
} from 'lucide-react';

type Person = {
  id: string;
  name: string;
  role: 'student' | 'professor';
  avatarUrl?: string;
  coverUrl?: string;
  program?: string;
  semester?: number | null;
  department?: string;
  designation?: string;
  bio?: string;
  skills?: string;
  website?: string;
  linkedin?: string;
  github?: string;
  qualification?: string;
  research?: string;
  office?: string;
  officeHours?: string;
};

function safeExternalUrl(value?: string) {
  if (!value) return '';
  const trimmed = value.trim();
  if (!trimmed) return '';

  const candidate = /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : '';
  } catch {
    return '';
  }
}

export default function PeopleProfile() {
  const { id } = useParams<{ id: string }>();
  const [person, setPerson] = useState<Person | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(`/api/people/${encodeURIComponent(id || '')}`, {
          credentials: 'include'
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Profile could not be found.');
        }

        if (active) setPerson(data.person || null);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load this profile.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProfile();

    return () => {
      active = false;
    };
  }, [id]);

  const initials = (name: string) =>
    name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

  const links = person ? [
    { label: 'Website', value: person.website, icon: Globe },
    { label: 'LinkedIn', value: person.linkedin, icon: Link2 },
    { label: 'GitHub', value: person.github, icon: Code }
  ].map((item) => ({ ...item, href: safeExternalUrl(item.value) }))
    .filter((item) => item.href) : [];

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <RefreshCw className="mx-auto animate-spin text-blue-600" size={30} />
          <p className="mt-3 text-sm text-slate-500">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (error || !person) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <UserRound className="mx-auto text-slate-300" size={48} />
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Profile unavailable</h1>
        <p className="mt-2 text-sm text-slate-500">
          {error || 'This profile could not be found.'}
        </p>
        <Link
          to="/people"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0e2a5c] px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <ArrowLeft size={17} />
          Back to People
        </Link>
      </div>
    );
  }

  const isProfessor = person.role === 'professor';

  return (
    <div className="min-h-screen bg-[#f3f6fb] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-5">

        <Link
          to="/people"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-[#0e2a5c]"
        >
          <ArrowLeft size={17} />
          Back to People Directory
        </Link>

        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="relative h-44 overflow-hidden bg-[#0e2a5c] sm:h-56">
            {(

              <img
                src={person.coverUrl || '/campus-building.jpg'}
                alt=""
                className="h-full w-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-[#0b2150]/70 via-[#0e2a5c]/25 to-transparent" />
          </div>

          <div className="relative z-20 px-5 pb-7 pt-5 sm:px-9">
            <div className="relative z-30 -mt-16 flex flex-col gap-4 sm:-mt-20 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                {person.avatarUrl ? (
                  <img
                    src={person.avatarUrl}
                    alt={person.name}
                    className="h-28 w-28 rounded-2xl border-4 border-white bg-white object-cover shadow-md sm:h-32 sm:w-32"
                  />
                ) : (
                  <div className="flex h-28 w-28 items-center justify-center rounded-2xl border-4 border-white bg-blue-600 text-3xl font-bold text-white shadow-md sm:h-32 sm:w-32">
                    {initials(person.name)}
                  </div>
                )}
              </div>

              <span className={`mb-2 inline-flex w-fit items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${
                isProfessor
                  ? 'bg-[#e8eefb] text-[#0e2a5c]'
                  : 'bg-[#fff1cc] text-[#0b2150]'
              }`}>
                {isProfessor ? <BriefcaseBusiness size={16} /> : <GraduationCap size={17} />}
                {isProfessor ? 'Professor' : 'Student'}
              </span>
            </div>

            <div className="mt-5">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {person.name}
              </h1>

              <p className="mt-2 text-base font-medium text-slate-600">
                {isProfessor
                  ? [person.designation, person.department].filter(Boolean).join(' · ') || 'Faculty member'
                  : [person.program, person.semester ? `Semester ${person.semester}` : ''].filter(Boolean).join(' · ') || 'Student'}
              </p>

              {links.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {links.map((item) => {
                    const Icon = item.icon;
                    return (
                      <a
                        key={item.label}
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-[#0e2a5c]"
                      >
                        <Icon size={17} />
                        {item.label}
                        <ExternalLink size={13} />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        <div className="grid gap-5 md:grid-cols-3">
          <div className="space-y-5 md:col-span-2">

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
                  <UserRound size={20} />
                </div>
                <h2 className="text-lg font-bold text-slate-900">About</h2>
              </div>

              <p className="mt-5 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                {person.bio || 'This person has not added a bio yet.'}
              </p>
            </section>

            {person.skills && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                    <Award size={20} />
                  </div>
                  <h2 className="text-lg font-bold text-slate-900">Skills & Interests</h2>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  {person.skills.split(',').map((skill) => skill.trim()).filter(Boolean).map((skill) => (
                    <span
                      key={skill}
                      className="rounded-xl bg-slate-100 px-3.5 py-2 text-sm font-medium text-slate-700"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {isProfessor && (person.qualification || person.research) && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
                    <BookOpen size={20} />
                  </div>
                  <h2 className="text-lg font-bold text-slate-900">Academic Background</h2>
                </div>

                {person.qualification && (
                  <div className="mt-5">
                    <h3 className="text-sm font-semibold text-slate-800">Qualifications</h3>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-600">{person.qualification}</p>
                  </div>
                )}

                {person.research && (
                  <div className="mt-5">
                    <h3 className="text-sm font-semibold text-slate-800">Research & Interests</h3>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-600">{person.research}</p>
                  </div>
                )}
              </section>
            )}
          </div>

          <aside className="space-y-4">
            <section className="overflow-hidden rounded-2xl border border-teal-100 bg-white shadow-sm">
              <div className="bg-gradient-to-r from-teal-800 to-[#123b4a] px-5 py-4 text-white">
                <p className="text-xs font-semibold uppercase tracking-widest text-teal-100">Member details</p>
                <h2 className="mt-1 text-base font-bold">Profile information</h2>
              </div>

              <div className="space-y-4 bg-gradient-to-b from-teal-50/70 to-white p-5">
                {isProfessor ? (
                  <>
                    <div className="flex gap-3">
                      <BriefcaseBusiness className="mt-0.5 shrink-0 text-teal-700" size={19} />
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Department</p>
                        <p className="mt-1 text-sm font-semibold text-slate-800">{person.department || 'Not provided'}</p>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <Award className="mt-0.5 shrink-0 text-teal-700" size={19} />
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Designation</p>
                        <p className="mt-1 text-sm font-semibold text-slate-800">{person.designation || 'Not provided'}</p>
                      </div>
                    </div>
                    {person.office && (
                      <div className="flex gap-3">
                        <MapPin className="mt-0.5 shrink-0 text-teal-700" size={19} />
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Office</p>
                          <p className="mt-1 text-sm font-semibold text-slate-800">{person.office}</p>
                        </div>
                      </div>
                    )}
                    {person.officeHours && (
                      <div className="flex gap-3">
                        <Clock className="mt-0.5 shrink-0 text-teal-700" size={19} />
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Office Hours</p>
                          <p className="mt-1 whitespace-pre-wrap text-sm font-semibold text-slate-800">{person.officeHours}</p>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="flex gap-3">
                      <GraduationCap className="mt-0.5 shrink-0 text-teal-700" size={19} />
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Program</p>
                        <p className="mt-1 text-sm font-semibold text-slate-800">{person.program || 'Not provided'}</p>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <BookOpen className="mt-0.5 shrink-0 text-teal-700" size={19} />
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Semester</p>
                        <p className="mt-1 text-sm font-semibold text-slate-800">{person.semester || 'Not provided'}</p>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </section>

            {links.length > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-bold text-slate-900">Connect with {person.name.split(' ')[0]}</h3>
                <p className="mt-1 text-xs text-slate-500">Explore their professional links.</p>
                <div className="mt-4 space-y-2">
                  {links.map((item) => {
                    const Icon = item.icon;
                    return (
                      <a
                        key={item.label}
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-3 text-sm font-semibold text-slate-700 transition hover:border-teal-200 hover:bg-teal-50 hover:text-teal-800"
                      >
                        <span className="flex items-center gap-2">
                          <Icon size={17} />
                          {item.label}
                        </span>
                        <ExternalLink size={14} />
                      </a>
                    );
                  })}
                </div>
              </section>
            )}

            <div className="rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50 to-cyan-50 p-5">
              <div className="flex items-center gap-2 text-teal-900">
                <GraduationCap size={19} />
                <h3 className="text-sm font-bold">StudyLatch Community</h3>
              </div>
              <p className="mt-2 text-sm leading-6 text-teal-800">
                Discover students and faculty members from your college community.
              </p>
              <Link
                to="/people"
                className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-teal-900 hover:underline"
              >
                Explore people <ExternalLink size={14} />
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}







