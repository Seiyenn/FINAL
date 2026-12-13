# ParSU-SMART (hosted version)

Scholarship application tracker for students of Partido State University. The student can browse scholarships and terms, and create, view, edit and delete scholarship applications. A Student / Staff button in the sidebar switches the screens: staff see every student's applications and change their status. The applications table is the major table with full CRUD.

Stack: React (Vite) on Vercel, Express on Vercel, PostgreSQL on Supabase (no supabase-js, the server uses `pg`).

## Folder structure

- `client/` React app (`src/api.js` holds every fetch call)
- `server/` Express REST API (`index.js` exports `app`)
- `database/db_project.sql` original MySQL export from the Database project
- `database/supabase_schema.sql` PostgreSQL schema
- `database/supabase_seed.sql`, `database/supabase_seed_student_apps.sql` sample data (30 applications)
- `database/migration_application_fields.sql`, `database/migration_role_switch.sql` only for a database made from an older schema (run in this order)

## Run locally

1. In Supabase SQL Editor run `supabase_schema.sql`, then `supabase_seed.sql`, then `supabase_seed_student_apps.sql`.
2. `server/`: copy `.env.example` to `.env`, fill in `DATABASE_URL`, then `npm install` and `npm run dev`.
3. `client/`: copy `.env.example` to `.env`, set `VITE_API_URL=http://localhost:3000`, then `npm install` and `npm run dev`.

## Environment variables

| Where | Name | Purpose |
|---|---|---|
| server | `DATABASE_URL` | Supabase connection string |
| server | `CLIENT_URL` | allowed CORS origin (the Vercel client URL) |
| server | `DEMO_STUDENT_ID` | demo student, default 1 |
| client | `VITE_API_URL` | URL of the deployed API |

`.env` files are git-ignored. Only `.env.example` files are committed.

## Deploy

- Server: Vercel project with Root Directory `server`; set `DATABASE_URL` and `CLIENT_URL`.
- Client: Vercel project with Root Directory `client`; set `VITE_API_URL`. `client/vercel.json` rewrites all routes to `index.html` for React Router.

## API (major table: applications)

| Method | Route | Success |
|---|---|---|
| GET | `/api/applications` (`?q=`, `?status=`) | 200 list |
| GET | `/api/applications/:id` | 200 one, 404 if missing |
| POST | `/api/applications` | 201 created |
| PUT | `/api/applications/:id` | 200 updated (Pending only) |
| DELETE | `/api/applications/:id` | 204 (Pending only) |
| GET | `/api/scholarships`, `/api/scholarships/:id`, `/api/terms`, `/api/me` | lookups |

The client sends an `X-Role: student` or `X-Role: staff` header. For staff the list and detail routes cover all students, PUT takes `{ "status": "Approved" }` and changes only the status, and POST and DELETE answer 403. This is a demo switch only: there is no login, so it is not real access control.

Errors use the shape `{ "error": "...", "errors": ["..."] }`; validation errors also include `fields`.

Editable columns: `scholarship_id` (required, foreign key), `term_id` (required, foreign key), `contact_number`, `gwa`, `financial_need` (Low, Medium, High), `notes`.

## Security checklist

- SQL uses `$1` placeholders only.
- `.env` ignored, `.env.example` committed.
- Server-side validation on POST and PUT, same rules as the browser form.
- No `dangerouslySetInnerHTML`.
- Users get generic errors; details go to `console.error`.
- `/:id` must be a positive integer.
- The database password is not shared or committed.

## Changes from the Database project

- Moved from MySQL to PostgreSQL: `AUTO_INCREMENT` became `SERIAL`, `ENUM` became `VARCHAR` with `CHECK`, `DATETIME` became `TIMESTAMPTZ`.
- Three new columns on `applications` so the major table has more editable fields: `contact_number`, `gwa`, `financial_need`.
- Tables left out: `osas_staff`, `application_status_history`, `scholarship_requirement`, `requirement_type` and `submitted_document`. Only 4 tables remain: `applications` (full CRUD), and `students`, `scholarships`, `academic_term` (read-only lookups). `db_project.sql` still has all 9.
- Columns left out of `applications` and `students`: `assigned_staff_id`, `student_seen_no`, `password_hash`.
- Login and roles removed. A Student / Staff button replaces them; staff can only change the status of an application.
