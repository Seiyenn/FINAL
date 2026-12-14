# ParSU-SMART

A scholarship application management website for Partido State University (ParSU). Students can browse scholarships and manage their applications, while staff can review, approve, or reject submissions.

**Built with:** React, Express, and Supabase (PostgreSQL)  
**Deployment:** Vercel

## Project Structure

<<<<<<< HEAD
## Contents
=======
- `client/` – Frontend
- `server/` – Backend API
- `database/db_project.sql` – Original MySQL database
- `database/supabase_schema.sql` – Supabase database schema
>>>>>>> cc7af4bf78018f3d53eee7aaf7bc4842f1e333b4

## Installation

<<<<<<< HEAD
=======
1. Run `database/supabase_schema.sql` in the Supabase SQL Editor.
2. Set up the server `.env` using `.env.example`.
3. Set up the client `.env` using `.env.example`.
4. Run `npm install` in both folders.
5. Start the server and client using `npm run dev`.

## Environment Variables
>>>>>>> cc7af4bf78018f3d53eee7aaf7bc4842f1e333b4

- `DATABASE_URL` – Supabase connection string
- `CLIENT_URL` – Frontend URL
- `VITE_API_URL` – Backend API URL

## Deployment

<<<<<<< HEAD
The real `.env` file is not uploaded to GitHub, only the `.env.example`.

=======
Deploy the `server/` and `client/` folders as separate Vercel projects and configure their environment variables.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/applications` | View applications |
| GET | `/api/applications/:id` | View one application |
| POST | `/api/applications` | Add application |
| PUT | `/api/applications/:id` | Update application |
| DELETE | `/api/applications/:id` | Delete application |
>>>>>>> cc7af4bf78018f3d53eee7aaf7bc4842f1e333b4

## Database Updates

- Migrated from MySQL to PostgreSQL.
- Added `gwa` and `financial_need` fields.
- Uses four main tables: `applications`, `students`, `scholarships`, and `academic_term`.
- Removed the login system and added Student/Staff view switching.

## Security

<<<<<<< HEAD
Other tables are read only: `/api/scholarships`, `/api/terms`.

## Safety

- Database queries use `$1` placeholders
- Passwords stay in `.env`
- The server checks everything the form sends
- The `:id` has to be a positive number
- Users only see a simple error message, the real one goes to `console.error`
- No `dangerouslySetInnerHTML`

## Changes from the Original Database Project

- Switched from MySQL to PostgreSQL
- Added `gwa` and `financial_need` to `applications`
- Only 4 tables are used now: `applications`, `students`, `scholarships`, `academic_term`. The old file still has the origianl 9.
- Removed `assigned_staff_id`, `student_seen_no` and `password_hash`
- Removed the login. The Student / Staff button does the job now.
=======
- Environment variables are excluded from GitHub.
- Database queries use parameterized statements.
- Server-side input validation is implemented.
>>>>>>> cc7af4bf78018f3d53eee7aaf7bc4842f1e333b4
