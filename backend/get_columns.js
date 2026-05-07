import pg from 'pg';

const connectionString = "postgresql://postgres:lJIxMQBWYcP9LaF8@db.mqxsrcgqcsuevazdzlfi.supabase.co:5432/postgres";
const pool = new pg.Pool({ connectionString });

async function get() {
  try {
    const res = await pool.query("SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_schema = 'auth' AND table_name = 'users'");
    console.log(JSON.stringify(res.rows, null, 2));
  } catch (err) {
    console.error(err.message);
  } finally {
    await pool.end();
  }
}

get();
