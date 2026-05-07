import pg from 'pg';

const connectionString = "postgresql://postgres:lJIxMQBWYcP9LaF8@db.mqxsrcgqcsuevazdzlfi.supabase.co:5432/postgres";
const pool = new pg.Pool({ connectionString });

async function checkTriggers() {
  const client = await pool.connect();
  try {
    console.log("Checking pg_trigger for auth.users...");
    const res = await client.query(`
      SELECT tgname as trigger_name
      FROM pg_trigger
      WHERE tgrelid = 'auth.users'::regclass;
    `);
    console.log("Triggers on auth.users:", res.rows);

    console.log("\nChecking pg_trigger for public.users...");
    const res2 = await client.query(`
      SELECT tgname as trigger_name
      FROM pg_trigger
      WHERE tgrelid = 'public.users'::regclass;
    `);
    console.log("Triggers on public.users:", res2.rows);

  } catch (err) {
    console.error("Error:", err);
  } finally {
    client.release();
    await pool.end();
  }
}

checkTriggers();
