import pg from 'pg';

const connectionString = "postgresql://postgres:lJIxMQBWYcP9LaF8@db.mqxsrcgqcsuevazdzlfi.supabase.co:5432/postgres";
const pool = new pg.Pool({ connectionString });

const sql = `
DELETE FROM public.users;
DELETE FROM auth.users;

-- Insert Mentor (Nischay)
INSERT INTO auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at, confirmed_at,
  last_sign_in_at, raw_app_meta_data, raw_user_meta_data, is_super_admin,
  created_at, updated_at, instance_id
) VALUES (
  gen_random_uuid(), 'authenticated', 'authenticated', 'nischay@theboringpeople.in', 
  extensions.crypt('password123', extensions.gen_salt('bf')), now(), now(),
  now(), '{"provider":"email","providers":["email"]}', '{"role":"mentor", "display_name":"Nischay B K"}', false,
  now(), now(), NULL
);

-- Insert Student (Arjun)
INSERT INTO auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at, confirmed_at,
  last_sign_in_at, raw_app_meta_data, raw_user_meta_data, is_super_admin,
  created_at, updated_at, instance_id
) VALUES (
  gen_random_uuid(), 'authenticated', 'authenticated', '4SH24CS001@forge.local', 
  extensions.crypt('4SH24CS001', extensions.gen_salt('bf')), now(), now(),
  now(), '{"provider":"email","providers":["email"]}', '{"role":"student", "display_name":"Arjun Mehta", "student_id":1}', false,
  now(), now(), NULL
);
`;

async function run() {
  try {
    console.log("Reseeding users with more complete columns...");
    await pool.query(sql);
    console.log("Reseed successful.");
  } catch (err) {
    console.error("Error during reseed:", err.message);
  } finally {
    await pool.end();
  }
}

run();
