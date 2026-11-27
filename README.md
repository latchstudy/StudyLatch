# Study Latch

Copyright © 2026 Hem Bahadur Raut and Bishesh Danuwar. All rights reserved. See [LICENSE](LICENSE) for the terms applying to this repository's original work.

Study Latch is a React and TypeScript student portal with a Node.js API and a local SQLite database. The project uses Node.js 24 or newer because the API uses Node's built in SQLite module.

## Run locally

1. Install Node.js 24 or newer.
2. Copy `.env.example` to `.env` and change the administrator email and password. The administrator password must be at least 16 characters.
3. Start the API from the project root with 
pm run api`.
4. In a second terminal, run 
pm --prefix frontend install` and 
pm --prefix frontend run dev`.
5. Open the local address printed by Vite. The frontend forwards `/api` requests to the API on port 3001.

The database file is created at `data/student-ai.sqlite` by default. Set `DATABASE_PATH` to change its location. The folder is ignored by Git.

## Deploy with Vercel

The frontend deploys to Vercel, and `/api/*` is forwarded through a Vercel Function to the persistent Node API service. The SQLite database stays on the API service's persistent disk; it must not be placed in Vercel's temporary function storage.

1. Push this repository to GitHub and import it into Vercel with the repository root as the project root. The included `vercel.json` sets the frontend build and output directory.
2. Create the API service from `render.yaml`. Set `WEB_ORIGIN` to the exact Vercel production URL (for example, `https://your-project.vercel.app`) and enter the administrator and Resend values in the API host's environment settings.
3. In Vercel Project Settings → Environment Variables, add `BACKEND_ORIGIN` with the API service's origin only, such as `https://study-latch-api.onrender.com` (no `/api` suffix). Keep `VITE_API_URL` blank so browser requests use the same-origin Vercel proxy.
4. Configure email on the API service. Resend requires a verified sending domain for delivery to arbitrary recipients. If you do not own a domain, the included SMTP option can use a Gmail mailbox for low-volume verification mail: set `EMAIL_PROVIDER=smtp`, `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_SECURE=true`, `SMTP_USER` to your Gmail address, `SMTP_PASS` to a Google App Password, and `EMAIL_FROM` to that same Gmail address. Google requires 2-Step Verification for App Passwords and notes that they are less secure than signing in with Google; Gmail also enforces sending limits. Keep the app password private. If using Resend instead, set `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, and `EMAIL_FROM` to an address on your verified domain. Redeploy the API after adding variables.
5. After the first Vercel deployment, set `VITE_SITE_URL` to its public HTTPS URL in Vercel and redeploy. The build then creates `sitemap.xml` and points `robots.txt` to it. Add that sitemap in Google Search Console after verifying the deployed site.

The included API proxy returns a readable setup error when `BACKEND_ORIGIN` is missing and a readable availability error when the backend cannot be reached. Keep the API service's persistent disk enabled so user accounts, sessions, and college data survive restarts. Do not commit live keys or passwords.

## Accounts and roles

Students can register from the site. A first administrator is created at API startup when `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set. Public registration cannot create an administrator or professor. Administrators can manage user roles through the protected `/api/users` routes. Passwords are hashed with scrypt. Sessions use HTTP only cookies and expire after seven days. Sign in is rate limited.

## API overview

All endpoints are under `/api`.

| Endpoint | Purpose |
| --- | --- |
| `GET /health` | API and database status |
| `POST /auth/register` | Create a student account |
| `POST /auth/login` | Start a session |
| `POST /auth/logout` | End the current session |
| `GET /auth/me` | Return the signed in account |
| `GET /profile`, `PATCH /profile` | Read or update the current profile |
| `GET /dashboard/summary` | Return counts for the signed in role |
| `POST /auth/forgot-password` | Request a password reset link |
| `POST /auth/reset-password` | Change a password with a valid reset token |
| `/users` | Administrator only account management |
| `/courses`, `/assignments`, `/exams`, `/notices` | Academic records |
| `/projects` | Academic project briefs, team participation, submissions, and professor reviews |
| `/enrollments` | Enroll a student in a course |
| `/subjects`, `/timetable`, `/attendance`, `/notifications`, `/submissions`, `/materials`, `/events`, `/results` | Role protected student and academic records |

Request bodies use JSON. The development server permits the Vite origin only. Set `WEB_ORIGIN` to the deployed frontend origin in production and serve the site over HTTPS.

## Password reset email

Reset emails use Resend. Without an email provider, development mode writes the reset link to the API console. To send real emails, add a Resend API key and a verified sender address to your local `.env` as `RESEND_API_KEY` and `EMAIL_FROM`. Do not paste keys into chat or commit `.env`.

## Checks

- 
pm run test:api` exercises account creation, password validation, login, sessions, role restrictions, course access, profile updates, project team joins, submissions, reviews, and password reset.
- 
pm run build` builds the frontend.
- 
pm run lint` checks the frontend source.

## Scope and current limits

The API persists accounts, sessions, courses, assignments, exams, notices, enrollments, academic project briefs, teams, submissions, reviews, and role scoped records. The existing student, professor, and administrator screens have been restyled, but many of their lists and dashboard summaries still read the original sample data and are not yet wired to these API records. File uploads, password reset email delivery, and deployment configuration need service setup before they can be used in production. SQLite is suitable for local development and a small single server; use a managed PostgreSQL database before a multi server production deployment.

## Academic project workflow

Professors publish an academic brief with a description, requirements, team size, and deadline. Students browse open briefs, join solo or use a team invite code, then submit a project link with notes before the deadline. Professors review submissions with a score and written feedback. Students can see their team, submission status, and review from the project pages. The API enforces team limits, role access, and deadlines.


