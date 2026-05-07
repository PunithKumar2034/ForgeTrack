import pg from 'pg';

const connectionString = "postgresql://postgres:lJIxMQBWYcP9LaF8@db.mqxsrcgqcsuevazdzlfi.supabase.co:5432/postgres";
const pool = new pg.Pool({ connectionString });

async function diagnose() {
  const client = await pool.connect();
  try {
    console.log("Checking for triggers on auth.users...");
    const res = await client.query(`
      SELECT trigger_name, event_manipulation, action_statement
      FROM information_schema.triggers
      WHERE event_object_schema = 'auth' AND event_object_table = 'users';
    `);
    console.log("Triggers found:", res.rows);

    console.log("\nChecking for triggers on public.users...");
    const res2 = await client.query(`
      SELECT trigger_name, event_manipulation, action_statement
      FROM information_schema.triggers
      WHERE event_object_schema = 'public' AND event_object_table = 'users';
    `);
    console.log("Triggers found:", res2.rows);

    console.log("\nChecking for users in auth.users...");
    const res3 = await client.query("SELECT id, email, created_at FROM auth.users");
    console.log("Auth users:", res3.rows);

    console.log("\nChecking for users in public.users...");
    const res4 = await client.query("SELECT id, email, role FROM public.users");
    console.log("Public users:", res4.rows);

  } catch (err) {
    console.error("Diagnostic error:", err);
  } finally {
    client.release();
    await pool.end();
  }
}

diagnose();
