# ParSU-SMART

A scholarship application management website for Partido State University (ParSU). Students can browse scholarships and manage their applications, while staff can review, approve, or reject submissions.

**Built with:** React, Express, and Supabase (PostgreSQL)  
**Deployment:** Vercel

## Project Structure

- `client/` – Frontend
- `server/` – Backend API
- `database/db_project.sql` – Original MySQL database
- `database/supabase_schema.sql` – Supabase database schema

## Installation

1. Run `database/supabase_schema.sql` in the Supabase SQL Editor.
2. Set up the server `.env` using `.env.example`.
3. Set up the client `.env` using `.env.example`.
4. Run `npm install` in both folders.
5. Start the server and client using `npm run dev`.

## Environment Variables

- `DATABASE_URL` – Supabase connection string
- `CLIENT_URL` – Frontend URL
- `VITE_API_URL` – Backend API URL

## Deployment

Deploy the `server/` and `client/` folders as separate Vercel projects and configure their environment variables.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/applications` | View applications |
| GET | `/api/applications/:id` | View one application |
| POST | `/api/applications` | Add application |
| PUT | `/api/applications/:id` | Update application |
| DELETE | `/api/applications/:id` | Delete application |

## Database Updates

- Migrated from MySQL to PostgreSQL.
- Added `gwa` and `financial_need` fields.
- Uses four main tables: `applications`, `students`, `scholarships`, and `academic_term`.
- Removed the login system and added Student/Staff view switching.

## Security

- Environment variables are excluded from GitHub.
- Database queries use parameterized statements.
- Server-side input validation is implemented.