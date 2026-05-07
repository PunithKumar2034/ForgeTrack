import pg from 'pg';

const connectionString = "postgresql://postgres:lJIxMQBWYcP9LaF8@db.mqxsrcgqcsuevazdzlfi.supabase.co:5432/postgres";
const pool = new pg.Pool({ connectionString });

const sql = `
DELETE FROM public.users;
DELETE FROM auth.users;

-- Insert Mentor with ABSOLUTELY EVERY column filled to avoid Go scan errors
INSERT INTO auth.users (
  id, instance_id, aud, role, email, encrypted_password, 
  email_confirmed_at, invited_at, confirmation_token, confirmation_sent_at,
  recovery_token, recovery_sent_at, email_change_token_new, email_change,
  email_change_sent_at, last_sign_in_at, raw_app_meta_data, raw_user_meta_data,
  is_super_admin, created_at, updated_at, phone, phone_confirmed_at,
  phone_change, phone_change_token, phone_change_sent_at,
  email_change_token_current, email_change_confirm_status, banned_until,
  reauthentication_token, reauthentication_sent_at, is_sso_user, is_anonymous
) VALUES (
  '58414a3d-f3a8-4ec1-9a6d-b402459473dd', NULL, 'authenticated', 'authenticated', 'nischay@theboringpeople.in', 
  extensions.crypt('password123', extensions.gen_salt('bf')), 
  now(), NULL, '', NULL,
  '', NULL, '', '',
  NULL, now(), '{"provider":"email","providers":["email"]}', '{"role":"mentor", "display_name":"Nischay B K"}',
  false, now(), now(), NULL, NULL,
  '', '', NULL,
  '', 0, NULL,
  '', NULL, false, false
);

-- Sync to public.users
INSERT INTO public.users (id, email, role, display_name)
VALUES ('58414a3d-f3a8-4ec1-9a6d-b402459473dd', 'nischay@theboringpeople.in', 'mentor', 'Nischay B K');
`;

async function run() {
  try {
    console.log("Applying PERFECT auth record fix...");
    await pool.query(sql);
    console.log("Success! Auth record is now GoTrue-perfect.");
  } catch (err) {
    console.error("Error:", err.message);
  } finally {
    await pool.end();
  }
}

run();
