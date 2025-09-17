const pool = require('./db');
const bcrypt = require('bcrypt');

async function seed(){
  try{
    const conn = await pool.getConnection();
    await conn.query("CREATE DATABASE IF NOT EXISTS e_attend_db");
    await conn.query("USE e_attend_db");
    await conn.query(`CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(150) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      role ENUM('teacher','student','admin') NOT NULL DEFAULT 'student',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);
    const password = 'password123';
    const hashed = await bcrypt.hash(password, 10);
    await conn.query("INSERT IGNORE INTO users (id, name, email, password, role) VALUES (1, 'Demo Teacher', 'teacher@demo.com', ?, 'teacher')", [hashed]);
    await conn.query("INSERT IGNORE INTO users (id, name, email, password, role) VALUES (2, 'Demo Student', 'student@demo.com', ?, 'student')", [hashed]);
    console.log('Seed completed. Demo accounts: teacher@demo.com / student@demo.com (password123)');
    conn.release();
    process.exit(0);
  }catch(err){
    console.error('Seed error', err);
    process.exit(1);
  }
}
seed();
