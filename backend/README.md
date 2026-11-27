# Study Latch API

The API uses Node.js 24, Node's built in 
ode:sqlite` database, and browser sessions stored as hashed tokens. The database schema is created automatically on the first run.

## Start

From the project root, copy `.env.example` to `.env`, fill the administrator values, then run 
pm run api`. Set `API_PORT`, `DATABASE_PATH`, and `WEB_ORIGIN` in `.env` when needed. A first administrator is created only when `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set. The administrator password must be at least 16 characters.

## Routes

All routes use the `/api` prefix and JSON request bodies.

| Method | Route | Access |
| --- | --- | --- |
| GET | `/health` | Public status |
| POST | `/auth/register` | Public student/professor signup; emails a verification code |
| POST | `/auth/verify-email` | Verify signup code and create account |
| POST | `/auth/resend-verification` | Send a fresh signup verification code |
| POST | `/auth/login` | Public, rate limited |
| POST | `/auth/logout` | Current session |
| GET | `/auth/me` | Current session |
| GET, PATCH | `/profile` | Current account profile |
| GET | `/dashboard/summary` | Current role dashboard counts |
| POST | `/auth/forgot-password` | Public, rate limited |
| POST | `/auth/reset-password` | Public reset token |
| GET, POST | `/users` | Administrator |
| PATCH, DELETE | `/users/:id` | Administrator |
| GET, POST, PATCH, DELETE | `/courses` | Read signed in users, writes administrator |
| POST | `/enrollments` | Administrator |
| GET, POST, PATCH, DELETE | `/assignments` | Students read enrolled course assignments; professors manage their own; administrators manage all |
| GET, POST, PATCH, DELETE | `/exams` | Signed in read; professor or administrator create; administrator edit or delete |
| GET, POST, PATCH, DELETE | `/notices` | Signed in read; authoring role required for writes |
| GET, POST, PATCH, DELETE | `/subjects`, `/timetable`, `/attendance`, `/notifications`, `/submissions`, `/materials`, `/study-materials`, `/events`, `/results` | Session and role protected |
| GET | `/students` | Administrator |
| GET, POST, PATCH | `/projects` | Students browse and join; professor or administrator publishes and manages project briefs |
| POST | `/projects/:id/join` | Student, create a team or join with a team invite code |
| POST | `/projects/:id/submit` | Student participant, submit or update work before the deadline |
| PATCH | `/projects/:id/reviews/:submissionId` | Project author or administrator, score and give feedback |

Account sessions last seven days. Password reset tokens last 30 minutes and are stored as hashes. Password changes invalidate active sessions. Login and registration allow ten attempts per address within 15 minutes. Requests larger than one megabyte are rejected.

## Email keys

The API does not need a database URL, AI key, or other external service to run locally. Password reset email delivery is optional and uses Resend. Put `RESEND_API_KEY` and a verified `EMAIL_FROM` address in the local `.env` file. Without those values, development mode prints reset links to the API console so the flow can be checked. Production should use a configured email provider and HTTPS.

## Checks

Run 
pm run test:api` for API and password reset smoke checks.

## Deployment limits

Node currently marks its built in SQLite module experimental. This setup is self contained for local development and a single small server. For a production multi instance deployment, move to managed PostgreSQL, add deployment secrets, use HTTPS, and configure a durable email provider.

## Academic project workflow

A professor or administrator publishes a project brief with a future deadline and team size limit. Students join alone or join an existing team using its invite code. Team members share one submission link. The project author reviews work, assigns a score from 0 to 100, and leaves written feedback. The API checks project ownership, participant roles, team capacity, open status, and deadlines.


