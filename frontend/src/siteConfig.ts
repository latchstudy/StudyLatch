export const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export const SITE = {
  name: 'Study Latch',
  // Set the deployed application URL in SEO configuration when the hosting domain is known.
  url: import.meta.env.VITE_SITE_URL || '',
  institution: 'G.P. Koirala Memorial College',
  affiliation: 'Tribhuvan University',
  address: 'Gangahiti, Chabahil-7, Kathmandu, Nepal',
  email: 'latchstudy@gmail.com',
  institutionWebsite: 'https://gpkmc.edu.np',
  updated: 'November 2026',
  description: 'Study Latch is the student and faculty workspace for G.P. Koirala Memorial College, affiliated with Tribhuvan University.',
  creators: ['Hem Bahadur Raut', 'Bishesh Danuwar'],
};
