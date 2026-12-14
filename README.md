# ParSU-SMART

A website for applying for scholarships at Partido State University.

A student can look at scholarships, send an application, and edit or delete it. There is a button on the side to switch to "staff view", where you can see everyone's applications and approve or reject them.

Made with React, Express and Supabase (PostgreSQL). Hosted on Vercel.

## What's in here

- `client/` the website you see
- `server/` the API the website talks to
- `database/db_project.sql` the old MySQL database from our Database project
- `database/supabase_schema.sql` the new database. Paste it into the Supabase SQL Editor and run it.

## How to run it on your computer

1. Run `database/supabase_schema.sql` in Supabase.
2. Go to `server/`, copy `.env.example` to `.env`, and paste your `DATABASE_URL`. Then `npm install` and `npm run dev`.
3. Go to `client/`, copy `.env.example` to `.env`, and set `VITE_API_URL=http://localhost:3000`. Then `npm install` and `npm run dev`.

## Settings (.env)

- `DATABASE_URL` the Supabase connection link (server)
- `CLIENT_URL` the website's link (server)
- `VITE_API_URL` the API's link (client)

The real `.env` files are not uploaded to GitHub, only the `.env.example` ones.

## Putting it online

Make two Vercel projects from the same repo. One uses the `server` folder, the other uses the `client` folder. Add the settings above to each.

## API

The main table is `applications`.

- `GET /api/applications` get all (you can search with `?q=` and filter with `?status=`)
- `GET /api/applications/:id` get one
- `POST /api/applications` add one
- `PUT /api/applications/:id` edit one
- `DELETE /api/applications/:id` delete one

Other tables are read only: `/api/scholarships`, `/api/terms`.

## Safety

- Database queries use `$1` placeholders
- Passwords stay in `.env`
- The server checks everything the form sends
- The `:id` has to be a positive number
- Users only see a simple error message, the real one goes to `console.error`
- No `dangerouslySetInnerHTML`

## What we changed from the Database project

- Switched from MySQL to PostgreSQL
- Added `gwa` and `financial_need` to `applications`
- Only 4 tables are used now: `applications`, `students`, `scholarships`, `academic_term`. The old file still has all 9.
- Removed `assigned_staff_id`, `student_seen_no` and `password_hash`
- Removed the login. The Student / Staff button does the job now.
