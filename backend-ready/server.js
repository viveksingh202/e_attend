const express = require('express');
require('dotenv').config();
const cors = require('cors');
const pool = require('./db');
const { router: authRouter, authMiddleware } = require('./routes/auth');
const qrRouter = require('./routes/qr');
const attendanceRouter = require('./routes/attendance');
const reportsRouter = require('./routes/reports');
const academicsRouter = require('./routes/academics');
const { sendEmail, sendSMS } = require('./utils/mailer');
const cron = require('node-cron');

const app = express();
app.use(cors());
app.use(express.json());

// Trust proxy to get real IP addresses
app.set('trust proxy', true);

app.use('/api/auth', authRouter);
app.use('/api/qr', qrRouter);
app.use('/api/attendance', attendanceRouter);
app.use('/api/reports', reportsRouter);
app.use('/api/academics', academicsRouter);

app.get('/', (req,res)=> res.send('E-Attend backend running'));

cron.schedule('0 2 * * *', async ()=>{
  try{
    console.log('[CRON] Running daily attendance check');
    const [students] = await pool.query('SELECT id, name, email FROM users WHERE role="student"');
    for(const s of students){
      const [totalRes] = await pool.query('SELECT COUNT(*) as total FROM attendance WHERE student_id = ?', [s.id]);
      const [presentRes] = await pool.query('SELECT COUNT(*) as present FROM attendance WHERE student_id = ? AND status="present"', [s.id]);
      const total = totalRes[0].total;
      const present = presentRes[0].present;
      if(total === 0) continue;
      const pct = (present / total) * 100;
      if(pct < 75){
        const msg = `Alert: Your attendance is ${pct.toFixed(1)}%. Please improve to avoid consequences.`;
        await sendEmail(s.email, 'Attendance Alert', msg);
        await sendSMS(s.email, msg);
        console.log('[CRON] Alert sent to', s.email, pct);
      }
    }
  }catch(err){ console.error('[CRON ERR]', err); }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, ()=> console.log(`Server started on ${PORT}`));
