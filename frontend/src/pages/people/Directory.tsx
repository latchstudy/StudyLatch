import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search, Users, GraduationCap, BriefcaseBusiness,
  ArrowUpRight, UserRound, RefreshCw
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
};

type Filter = 'all' | 'student' | 'professor';

export default function Directory() {
  const [people, setPeople] = useState<Person[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPeople = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/people', {
        credentials: 'include'
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Unable to load people.');
      }

      setPeople(Array.isArray(data.people) ? data.people : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPeople();
  }, []);

  const filteredPeople = useMemo(() => {
    const term = search.trim().toLowerCase();

    return people.filter((person) => {
      const matchesRole = filter === 'all' || person.role === filter;

      const searchable = [
        person.name,
        person.program,
        person.department,
        person.designation,
        person.bio,
        person.skills
      ].join(' ').toLowerCase();

      return matchesRole && (!term || searchable.includes(term));
    });
  }, [people, search, filter]);

  const students = people.filter((person) => person.role === 'student').length;
  const professors = people.filter((person) => person.role === 'professor').length;

  const initials = (name: string) =>
    name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-7">

        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-blue-700 to-sky-600 px-6 py-9 text-white shadow-lg sm:px-10 sm:py-12">
          <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-32 right-1/3 h-64 w-64 rounded-full bg-sky-300/20 blur-3xl" />

          <div className="relative max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-sm font-medium">
              <Users size={16} />
              StudyLatch Community
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              People Directory
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100 sm:text-base">
              Discover students and professors, explore their interests,
              and connect with your college community.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <div className="flex items-center gap-2 rounded-xl bg-white/15 px-4 py-3 backdrop-blur">
                <Users size={19} />
                <div>
                  <div className="text-xl font-bold">{people.length}</div>
                  <div className="text-xs text-blue-100">People</div>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-white/15 px-4 py-3 backdrop-blur">
                <GraduationCap size={20} />
                <div>
                  <div className="text-xl font-bold">{students}</div>
                  <div className="text-xs text-blue-100">Students</div>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-white/15 px-4 py-3 backdrop-blur">
                <BriefcaseBusiness size={19} />
                <div>
                  <div className="text-xl font-bold">{professors}</div>
                  <div className="text-xs text-blue-100">Professors</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Explore people</h2>
              <p className="mt-1 text-sm text-slate-500">
                Find someone in your college community.
              </p>
            </div>

            <div className="relative w-full lg:max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, course, department, skills..."
                className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {([
              { value: 'all', label: 'Everyone', count: people.length },
              { value: 'student', label: 'Students', count: students },
              { value: 'professor', label: 'Professors', count: professors }
            ] as const).map((item) => (
              <button
                key={item.value}
                onClick={() => setFilter(item.value)}
                className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  filter === item.value
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-blue-700'
                }`}
              >
                {item.label}
                <span className={`ml-2 ${filter === item.value ? 'text-blue-100' : 'text-slate-400'}`}>
                  {item.count}
                </span>
              </button>
            ))}
          </div>
        </section>

        {loading && (
          <div className="flex min-h-56 items-center justify-center rounded-2xl border border-slate-200 bg-white">
            <div className="text-center">
              <RefreshCw className="mx-auto animate-spin text-blue-600" size={28} />
              <p className="mt-3 text-sm text-slate-500">Loading people...</p>
            </div>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="font-semibold text-red-700">{error}</p>
            <button
              onClick={loadPeople}
              className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !error && filteredPeople.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <Users className="mx-auto text-slate-300" size={42} />
            <h3 className="mt-4 text-lg font-bold text-slate-800">
              {people.length === 0 ? 'No profiles yet' : 'No matching people'}
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              {people.length === 0
                ? 'Student and professor profiles will appear here.'
                : 'Try another name, keyword, or filter.'}
            </p>
            {search && (
              <button
                onClick={() => setSearch('')}
                className="mt-4 text-sm font-semibold text-blue-600 hover:underline"
              >
                Clear search
              </button>
            )}
          </div>
        )}

        {!loading && !error && filteredPeople.length > 0 && (
          <>
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">
                Showing <span className="font-semibold text-slate-800">{filteredPeople.length}</span> people
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filteredPeople.map((person) => (
                <article
                  key={person.id}
                  className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl"
                >
                  <div className="relative h-28 overflow-hidden bg-gradient-to-r from-blue-100 via-indigo-100 to-sky-100">
                    {person.coverUrl && (
                      <img
                        src={person.coverUrl}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    )}
                    <span className={`absolute right-4 top-4 rounded-full px-3 py-1 text-xs font-semibold ${
                      person.role === 'professor'
                        ? 'bg-violet-100 text-violet-700'
                        : 'bg-blue-100 text-blue-700'
                    }`}>
                      {person.role === 'professor' ? 'Professor' : 'Student'}
                    </span>
                  </div>

                  <div className="px-5 pb-5">
                    <div className="-mt-10 mb-3 flex items-end justify-between">
                      {person.avatarUrl ? (
                        <img
                          src={person.avatarUrl}
                          alt={person.name}
                          className="h-20 w-20 rounded-2xl border-4 border-white bg-white object-cover shadow-sm"
                        />
                      ) : (
                        <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-white bg-blue-600 text-xl font-bold text-white shadow-sm">
                          {initials(person.name)}
                        </div>
                      )}
                    </div>

                    <h3 className="truncate text-lg font-bold text-slate-900">
                      {person.name}
                    </h3>

                    <p className="mt-1 min-h-5 text-sm font-medium text-slate-500">
                      {person.role === 'professor'
                        ? [person.designation, person.department].filter(Boolean).join(' · ') || 'Faculty member'
                        : [person.program, person.semester ? `Semester ${person.semester}` : ''].filter(Boolean).join(' · ') || 'Student'}
                    </p>

                    <p className="mt-3 min-h-[3rem] text-sm leading-6 text-slate-600">
                      {person.bio
                        ? person.bio.length > 115
                          ? `${person.bio.slice(0, 115)}...`
                          : person.bio
                        : 'This person has not added a bio yet.'}
                    </p>

                    {person.skills && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {person.skills.split(',').map((skill) => skill.trim()).filter(Boolean).slice(0, 3).map((skill) => (
                          <span key={skill} className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}

                    <Link
                      to={`/people/${encodeURIComponent(person.id)}`}
                      className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700 transition hover:border-blue-600 hover:bg-blue-600 hover:text-white"
                    >
                      <UserRound size={17} />
                      View Profile
                      <ArrowUpRight size={16} className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
