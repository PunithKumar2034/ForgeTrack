import pg from 'pg';

const connectionString = "postgresql://postgres:lJIxMQBWYcP9LaF8@db.mqxsrcgqcsuevazdzlfi.supabase.co:5432/postgres";
const pool = new pg.Pool({ connectionString });

async function check() {
  try {
    const res = await pool.query("SELECT nspname FROM pg_extension e JOIN pg_namespace n ON e.extnamespace = n.oid WHERE extname = 'pgcrypto'");
    console.log("pgcrypto schema:", res.rows[0]?.nspname);
  } catch (err) {
    console.error(err.message);
  } finally {
    await pool.end();
  }
}

check();
