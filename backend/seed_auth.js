import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../frontend/.env.local') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Supabase credentials missing. Check ../frontend/.env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

const users = [
  { email: 'nischay@theboringpeople.in', password: 'password123', metadata: { role: 'mentor', display_name: 'Nischay B K' } },
  { email: 'varun@theboringpeople.in', password: 'password123', metadata: { role: 'mentor', display_name: 'Varun' } },
  { email: '4SH24CS001@forge.local', password: 'password123', metadata: { role: 'student', student_id: 1, display_name: 'Arjun Mehta' } }
];

async function seed() {
  console.log('Starting API-based seeding...');
  
  for (const user of users) {
    console.log(`Signing up ${user.email}...`);
    const { data, error } = await supabase.auth.signUp({
      email: user.email,
      password: user.password,
      options: {
        data: user.metadata
      }
    });

    if (error) {
      if (error.message.includes('already registered')) {
        console.log(`User ${user.email} already exists.`);
      } else {
        console.error(`Error creating ${user.email}:`, error.message);
      }
    } else {
      console.log(`User ${user.email} signed up successfully!`);
      // Note: If email confirmation is enabled, they still won't be able to login without confirming.
    }
  }
  
  console.log('Seeding finished.');
}

seed();
