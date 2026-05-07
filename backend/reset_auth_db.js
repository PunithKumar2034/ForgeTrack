import pg from 'pg';

const connectionString = "postgresql://postgres:lJIxMQBWYcP9LaF8@db.mqxsrcgqcsuevazdzlfi.supabase.co:5432/postgres";
const pool = new pg.Pool({ connectionString });

async function reset() {
  const client = await pool.connect();
  try {
    console.log("Cleaning up auth.users and public.users...");
    
    // Disable triggers if any (optional but safe)
    await client.query("SET session_replication_role = 'replica';");
    
    // Delete all users to start fresh
    // We do this because manual inserts into auth.users often cause 500 errors if metadata/instance_id/hashes are slightly off
    await client.query("DELETE FROM public.users;");
    await client.query("DELETE FROM auth.users;");
    await client.query("DELETE FROM students;");
    
    await client.query("SET session_replication_role = 'origin';");
    
    console.log("Cleanup successful. All users removed from auth and public tables.");
    console.log("\nNOW: Please use the frontend with '?debug=true' to create a valid user via the Supabase API.");
    console.log("Example: http://localhost:5173/?debug=true");

  } catch (err) {
    console.error("Reset error:", err);
  } finally {
    client.release();
    await pool.end();
  }
}

reset();
