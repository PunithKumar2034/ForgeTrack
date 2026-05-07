import pg from 'pg';

const connectionString = "postgresql://postgres:lJIxMQBWYcP9LaF8@db.mqxsrcgqcsuevazdzlfi.supabase.co:5432/postgres";

const pool = new pg.Pool({ connectionString });

const sql = `
-- -- Drop existing tables to be safe (if running multiple times)
-- DROP TABLE IF EXISTS attendance CASCADE;
-- DROP TABLE IF EXISTS materials CASCADE;
-- DROP TABLE IF EXISTS sessions CASCADE;
-- DROP TABLE IF EXISTS public.users CASCADE;  // Preserve Supabase auth users
-- DROP TABLE IF EXISTS students CASCADE;
-- DROP TABLE IF EXISTS import_log CASCADE;

-- -- Now that tables are dropped, we can drop functions separately if they exist
-- DROP FUNCTION IF EXISTS create_student_auth_account;
-- DROP FUNCTION IF EXISTS check_attendance_date_fn;

-- 1. Tables Creation
CREATE TABLE students (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  usn TEXT UNIQUE NOT NULL,
  admission_number TEXT,
  email TEXT,
  branch_code TEXT NOT NULL,
  batch TEXT DEFAULT '2024-2028',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE sessions (
  id SERIAL PRIMARY KEY,
  date DATE NOT NULL UNIQUE,
  topic TEXT NOT NULL,
  month_number INTEGER NOT NULL,
  duration_hours DECIMAL(3,1) DEFAULT 2.0,
  session_type TEXT DEFAULT 'offline',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE import_log (
  id SERIAL PRIMARY KEY,
  filename TEXT NOT NULL,
  uploaded_by TEXT NOT NULL,
  uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  total_rows INTEGER NOT NULL,
  imported_rows INTEGER NOT NULL,
  skipped_rows INTEGER NOT NULL,
  warnings TEXT,
  column_mapping TEXT,
  status TEXT NOT NULL
);

CREATE TABLE attendance (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  session_id INTEGER NOT NULL REFERENCES sessions(id),
  present BOOLEAN NOT NULL,
  marked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  marked_by TEXT DEFAULT 'system',
  import_id INTEGER REFERENCES import_log(id),
  UNIQUE(student_id, session_id)
);

CREATE TABLE materials (
  id SERIAL PRIMARY KEY,
  session_id INTEGER NOT NULL REFERENCES sessions(id),
  title TEXT NOT NULL,
  type TEXT NOT NULL,
  url TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('mentor', 'student')),
  student_id INTEGER REFERENCES students(id),
  display_name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2 & 3. Constraints
CREATE OR REPLACE FUNCTION check_attendance_date_fn()
RETURNS TRIGGER AS $$
DECLARE
  session_date DATE;
BEGIN
  SELECT date INTO session_date FROM sessions WHERE id = NEW.session_id;
  IF session_date > CURRENT_DATE THEN
    RAISE EXCEPTION 'Attendance date cannot be in the future';
  END IF;
  IF session_date < '2025-08-04' THEN
    RAISE EXCEPTION 'Attendance date cannot be before program start date 2025-08-04';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER check_attendance_date_trigger
BEFORE INSERT OR UPDATE ON attendance
FOR EACH ROW
EXECUTE FUNCTION check_attendance_date_fn();

-- 4. RLS Policies
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE import_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Students RLS
CREATE POLICY "mentors_all_students" ON students FOR ALL USING (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'mentor')
);
CREATE POLICY "students_read_own" ON students FOR SELECT USING (
  id = (SELECT student_id FROM public.users WHERE id = auth.uid())
);

-- Sessions RLS
CREATE POLICY "mentors_all_sessions" ON sessions FOR ALL USING (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'mentor')
);
CREATE POLICY "students_read_sessions" ON sessions FOR SELECT USING (true);

-- Attendance RLS
CREATE POLICY "mentors_all_attendance" ON attendance FOR ALL USING (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'mentor')
);
CREATE POLICY "students_read_own_attendance" ON attendance FOR SELECT USING (
  student_id = (SELECT student_id FROM public.users WHERE id = auth.uid())
);

-- Materials RLS
CREATE POLICY "mentors_all_materials" ON materials FOR ALL USING (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'mentor')
);
CREATE POLICY "students_read_materials" ON materials FOR SELECT USING (true);

-- ImportLog RLS
CREATE POLICY "mentors_all_import_log" ON import_log FOR ALL USING (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'mentor')
);

-- public.users RLS
CREATE POLICY "users_read_all" ON public.users FOR SELECT USING (true);
CREATE POLICY "mentors_all_users" ON public.users FOR ALL USING (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'mentor')
);

-- 6. Auth Trigger
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION create_student_auth_account()
RETURNS TRIGGER AS $$
DECLARE
  new_user_id UUID;
  encrypted_pw TEXT;
  target_instance_id UUID;
BEGIN
  -- Fetch the real instance_id from existing auth users or default to zeros
  SELECT instance_id INTO target_instance_id FROM auth.users LIMIT 1;
  IF target_instance_id IS NULL THEN
    target_instance_id := '00000000-0000-0000-0000-000000000000';
  END IF;

  new_user_id := gen_random_uuid();
  encrypted_pw := crypt(NEW.usn, gen_salt('bf'));

  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_super_admin,
    confirmation_token, recovery_token, email_change_token_new, email_change_token_current
  ) VALUES (
    new_user_id, target_instance_id, 'authenticated', 'authenticated',
    NEW.usn || '@forge.local', encrypted_pw, NOW(), NOW(), NOW(),
    '{"provider": "email", "providers": ["email"]}',
    jsonb_build_object('role', 'student', 'student_id', NEW.id), false,
    '', '', '', ''
  );

  INSERT INTO public.users (id, email, role, student_id, display_name)
  VALUES (new_user_id, NEW.usn || '@forge.local', 'student', NEW.id, NEW.name);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER create_student_auth_account_trigger
AFTER INSERT ON students
FOR EACH ROW
EXECUTE FUNCTION create_student_auth_account();

-- Insert Mentors safely using the project's real instance_id
DO $$
DECLARE
  m_id1 UUID := gen_random_uuid();
  m_id2 UUID := gen_random_uuid();
  target_instance_id UUID;
BEGIN
  -- Fetch the real instance_id
  SELECT instance_id INTO target_instance_id FROM auth.users LIMIT 1;
  IF target_instance_id IS NULL THEN
    target_instance_id := '00000000-0000-0000-0000-000000000000';
  END IF;

  -- Nischay
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'nischay@theboringpeople.in') THEN
    INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_super_admin, confirmation_token, recovery_token, email_change_token_new, email_change_token_current)
    VALUES (m_id1, target_instance_id, 'authenticated', 'authenticated', 'nischay@theboringpeople.in', crypt('password123', gen_salt('bf')), NOW(), NOW(), NOW(), '{"provider": "email", "providers": ["email"]}', '{"role":"mentor"}', false, '', '', '', '');
    
    INSERT INTO public.users (id, email, role, display_name) 
    VALUES (m_id1, 'nischay@theboringpeople.in', 'mentor', 'Nischay B K');
  END IF;

  -- Varun
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'varun@theboringpeople.in') THEN
    INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_super_admin, confirmation_token, recovery_token, email_change_token_new, email_change_token_current)
    VALUES (m_id2, target_instance_id, 'authenticated', 'authenticated', 'varun@theboringpeople.in', crypt('password123', gen_salt('bf')), NOW(), NOW(), NOW(), '{"provider": "email", "providers": ["email"]}', '{"role":"mentor"}', false, '', '', '', '');
    
    INSERT INTO public.users (id, email, role, display_name) 
    VALUES (m_id2, 'varun@theboringpeople.in', 'mentor', 'Varun');
  END IF;
END $$;
`;

async function setup() {
  try {
    console.log("Running Phase 1 schema setup...");
    await pool.query(sql);
    console.log("Schema created successfully.");
  } catch (err) {
    console.error("Error setting up database:", err);
  } finally {
    await pool.end();
  }
}

setup();
