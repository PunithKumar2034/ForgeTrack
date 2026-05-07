import pg from 'pg';

const connectionString = "postgresql://postgres:lJIxMQBWYcP9LaF8@db.mqxsrcgqcsuevazdzlfi.supabase.co:5432/postgres";
const pool = new pg.Pool({ connectionString });

const sql = `
-- Drop problematic policies
DROP POLICY IF EXISTS "mentors_all_students" ON students;
DROP POLICY IF EXISTS "students_read_own" ON students;
DROP POLICY IF EXISTS "mentors_all_sessions" ON sessions;
DROP POLICY IF EXISTS "students_read_sessions" ON sessions;
DROP POLICY IF EXISTS "mentors_all_attendance" ON attendance;
DROP POLICY IF EXISTS "students_read_own_attendance" ON attendance;
DROP POLICY IF EXISTS "mentors_all_materials" ON materials;
DROP POLICY IF EXISTS "students_read_materials" ON materials;
DROP POLICY IF EXISTS "mentors_all_import_log" ON import_log;
DROP POLICY IF EXISTS "mentors_all_users" ON public.users;
DROP POLICY IF EXISTS "users_read_all" ON public.users;

-- Create a helper function to check if user is mentor (Security Definer avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.is_mentor()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (SELECT (auth.jwt() -> 'user_metadata' ->> 'role') = 'mentor');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Re-apply policies using the helper function or direct JWT check
-- This avoids querying public.users within the policy itself

-- Users
CREATE POLICY "users_read_all" ON public.users FOR SELECT USING (true);
CREATE POLICY "mentors_all_users" ON public.users FOR ALL USING ( public.is_mentor() );

-- Students
CREATE POLICY "mentors_all_students" ON students FOR ALL USING ( public.is_mentor() );
CREATE POLICY "students_read_own" ON students FOR SELECT USING (
  id = (SELECT student_id FROM public.users WHERE id = auth.uid())
);

-- Sessions
CREATE POLICY "mentors_all_sessions" ON sessions FOR ALL USING ( public.is_mentor() );
CREATE POLICY "students_read_sessions" ON sessions FOR SELECT USING (true);

-- Attendance
CREATE POLICY "mentors_all_attendance" ON attendance FOR ALL USING ( public.is_mentor() );
CREATE POLICY "students_read_own_attendance" ON attendance FOR SELECT USING (
  student_id = (SELECT student_id FROM public.users WHERE id = auth.uid())
);

-- Materials
CREATE POLICY "mentors_all_materials" ON materials FOR ALL USING ( public.is_mentor() );
CREATE POLICY "students_read_materials" ON materials FOR SELECT USING (true);

-- Import Log
CREATE POLICY "mentors_all_import_log" ON import_log FOR ALL USING ( public.is_mentor() );
`;

async function run() {
  try {
    console.log("Fixing RLS recursion errors...");
    await pool.query(sql);
    console.log("Success! RLS policies are now recursion-free.");
  } catch (err) {
    console.error("Error:", err.message);
  } finally {
    await pool.end();
  }
}

run();
