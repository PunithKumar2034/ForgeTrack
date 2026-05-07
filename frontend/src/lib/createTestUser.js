import { supabase } from './supabase';

export async function createTestUsers() {
  const users = [
    { email: 'nischay@theboringpeople.in', password: 'password123', metadata: { role: 'mentor', display_name: 'Nischay B K' } },
    { email: 'varun@theboringpeople.in', password: 'password123', metadata: { role: 'mentor', display_name: 'Varun' } },
    { email: '4SH24CS001@forge.local', password: 'password123', metadata: { role: 'student', student_id: 1, display_name: 'Arjun Mehta' } }
  ];

  console.log('Starting test user creation...');

  for (const user of users) {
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
      console.log(`User ${user.email} created successfully!`);
      
      // Also ensure they exist in public.users
      const { error: publicError } = await supabase
        .from('users')
        .upsert({
          id: data.user.id,
          email: user.email,
          role: user.metadata.role,
          display_name: user.metadata.display_name,
          student_id: user.metadata.student_id || null
        });
        
      if (publicError) {
        console.error(`Error syncing ${user.email} to public.users:`, publicError.message);
      }
    }
  }
  
  console.log('Test user creation process finished.');
}
