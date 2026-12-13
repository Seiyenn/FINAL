import 'dotenv/config';
import pg from 'pg';

// DATE columns come back as plain 'YYYY-MM-DD' text (no timezone shifting)
pg.types.setTypeParser(1082, (v) => v);
// COUNT(*) comes back as a number instead of text
pg.types.setTypeParser(20, (v) => parseInt(v, 10));

// One shared connection pool to Supabase (PostgreSQL), reused by every request
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === 'off' ? false : { rejectUnauthorized: false },
  max: 3,
});

export default pool;
