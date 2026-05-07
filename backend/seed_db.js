import pg from 'pg';

const connectionString = "postgresql://postgres:lJIxMQBWYcP9LaF8@db.mqxsrcgqcsuevazdzlfi.supabase.co:5432/postgres";
const pool = new pg.Pool({ connectionString });

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    console.log("Seeding data...");

    // 1. Insert Students
    const studentNames = [
      "Arjun Mehta", "Sanya Iyer", "Rahul Sharma", "Priya Kulkarni", "Vikram Singh",
      "Ananya Das", "Rohan Gupta", "Ishita Rao", "Aditya Verma", "Kavya Nair",
      "Manish Reddy", "Sneha Joshi", "Abhishek Patil", "Divya Menon", "Siddharth Jain",
      "Tanvi Hegde", "Aakash Mishra", "Megha Kapoor", "Varun Deshpande", "Anjali Saxena",
      "Pranav Bhat", "Ritu Phogat", "Kiran More", "Shreya Ghoshal", "Nikhil Kamath"
    ];

    const branchCodes = ["CS", "AI", "IS"];
    const students = [];

    for (let i = 0; i < studentNames.length; i++) {
      const usn = `4SH24CS${(i + 1).toString().padStart(3, '0')}`;
      const res = await client.query(
        "INSERT INTO students (name, usn, branch_code, batch) VALUES ($1, $2, $3, $4) RETURNING id",
        [studentNames[i], usn, branchCodes[i % 3], "2024-2028"]
      );
      students.push(res.rows[0].id);
    }

    // 2. Insert Sessions
    const sessions = [
      { date: '2026-03-01', topic: '8-Layer AI Stack', month: 4 },
      { date: '2026-03-03', topic: 'Tokenization & Embeddings', month: 4 },
      { date: '2026-03-06', topic: 'Vector Databases (pgvector)', month: 4 },
      { date: '2026-03-08', topic: 'Semantic Search & RAG', month: 4 },
      { date: '2026-03-10', topic: 'Prompt Engineering Techniques', month: 4 },
      { date: '2026-04-01', topic: 'ReAct Agent Pattern', month: 5 },
      { date: '2026-04-04', topic: 'Function Calling in LLMs', month: 5 },
      { date: '2026-04-06', topic: 'Multi-Agent Orchestration', month: 5 },
      { date: '2026-04-08', topic: 'Autonomous Research Agents', month: 5 },
      { date: '2026-04-11', topic: 'Tiered Autonomy Frameworks', month: 5 },
      { date: '2026-05-01', topic: 'Deployment & Quantization', month: 6 },
      { date: '2026-05-03', topic: 'Monitoring AI Apps', month: 6 },
      { date: '2026-05-04', topic: 'Evaluation & Benchmarking', month: 6 },
      { date: '2026-05-05', topic: 'Fine-Tuning Strategies', month: 6 },
      { date: '2026-05-06', topic: 'Capstone Project Kickoff', month: 6 }
    ];

    const sessionIds = [];
    for (const s of sessions) {
      const res = await client.query(
        "INSERT INTO sessions (date, topic, month_number) VALUES ($1, $2, $3) RETURNING id",
        [s.date, s.topic, s.month]
      );
      sessionIds.push(res.rows[0].id);
    }

    // 3. Insert Attendance (70-90% attendance)
    for (const studentId of students) {
      for (const sessionId of sessionIds) {
        const isPresent = Math.random() > 0.2; // 80% attendance avg
        await client.query(
          "INSERT INTO attendance (student_id, session_id, present, marked_by) VALUES ($1, $2, $3, $4)",
          [studentId, sessionId, isPresent, 'seed_script']
        );
      }
    }

    // 4. Insert Materials
    for (const sessionId of sessionIds) {
      await client.query(
        "INSERT INTO materials (session_id, title, type, url) VALUES ($1, $2, $3, $4), ($1, $5, $6, $7)",
        [
          sessionId, 'Class Slides', 'slides', 'https://docs.google.com/presentation/d/example',
          'Session Recording', 'recording', 'https://youtube.com/watch?v=example'
        ]
      );
    }

    // 5. Insert Import Log
    await client.query(
      "INSERT INTO import_log (filename, uploaded_by, total_rows, imported_rows, skipped_rows, status) VALUES ($1, $2, $3, $4, $5, $6), ($7, $8, $9, $10, $11, $12)",
      [
        'month4_attendance.csv', 'Nischay B K', 125, 120, 5, 'completed',
        'month5_partial.xlsx', 'Varun', 100, 80, 20, 'partial'
      ]
    );

    await client.query('COMMIT');
    console.log("Seeding completed successfully.");
  } catch (err) {
    await client.query('ROLLBACK');
    console.error("Error seeding database:", err);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
