import pg from 'pg';

const connectionString = "postgresql://postgres:lJIxMQBWYcP9LaF8@db.mqxsrcgqcsuevazdzlfi.supabase.co:5432/postgres";
const pool = new pg.Pool({ connectionString });

const sql = `
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, role, display_name, student_id)
  VALUES (
    NEW.id, 
    NEW.email, 
    COALESCE(NEW.raw_user_meta_data->>'role', 'student'), 
    COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.email),
    (NEW.raw_user_meta_data->>'student_id')::INTEGER
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Manually sync current users since trigger was off
INSERT INTO public.users (id, email, role, display_name, student_id)
SELECT 
  id, 
  email, 
  COALESCE(raw_user_meta_data->>'role', 'student'), 
  COALESCE(raw_user_meta_data->>'display_name', email),
  (raw_user_meta_data->>'student_id')::INTEGER
FROM auth.users
ON CONFLICT (id) DO NOTHING;
`;

async function run() {
  try {
    console.log("Re-enabling sync trigger and manual syncing existing users...");
    await pool.query(sql);
    console.log("Success! Trigger re-enabled and users synced.");
  } catch (err) {
    console.error("Error:", err.message);
  } finally {
    await pool.end();
  }
}

run();
