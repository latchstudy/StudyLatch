# Study Latch API

Node.js 24 API for the Study Latch web app. Local development uses SQLite. Set `DATABASE_URL` to use Neon PostgreSQL in deployment. The database schema is created at startup.

## Local development

1. Copy `.env.example` to `.env` and set `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` (at least 16 characters).
2. Run `npm run api` from the repository root.
3. Start the frontend separately with `npm --prefix frontend run dev`.

## Free deployment

The repository includes a Render Blueprint for a free API service. It uses Neon for persistent PostgreSQL storage and EmailJS for email delivery over HTTPS. Free Render services sleep when idle, so the first request after a quiet period may take longer.

Set `WEB_ORIGIN` on Render to the Vercel website URL. Set `DATABASE_URL` to the Neon connection string. Set the EmailJS service ID, template ID, public key, and private key. Configure one EmailJS template with dynamic fields `{{to_email}}`, `{{subject}}`, and `{{{html_content}}}`; use the connected Gmail service as sender. Keep private keys in Render's secret settings.

After Render deploys, copy its service URL into Vercel as `BACKEND_ORIGIN` (without `/api`) and redeploy Vercel.

## Routes

All endpoints use `/api` and JSON request bodies. Main routes include signup and email verification, login/logout, password reset, profiles, users, courses, assignments, exams, notices, enrollments, student records, and academic projects. Role checks are enforced by the API.

Run `npm run test:api` for API smoke checks.
