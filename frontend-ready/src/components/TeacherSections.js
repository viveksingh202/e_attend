import React, { useEffect, useState } from 'react';
import API from '../api';
import HomeButton from './HomeButton';
import { getSavedUser, logoutUser } from '../utils/storage';

export default function TeacherSections({ embed = false }){
  const user = getSavedUser();
  const token = user?.token;
  if(!user || user.role !== 'teacher'){
    return <h2 className="text-red-600 p-6">❌ No teacher logged in</h2>;
  }
  const headers = { 'Content-Type':'application/json', Authorization: `Bearer ${token}` };
  const [sections, setSections] = useState([]);
  const [courses, setCourses] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [sectionForm, setSectionForm] = useState({ course_id:'', semester_id:'', name:'A', capacity:60 });

  async function load(){
    const [sec, course, sem] = await Promise.all([
      fetch(API('academics/sections'), { headers }),
      fetch(API('academics/courses'), { headers }),
      fetch(API('academics/semesters'), { headers })
    ]);
    const sj = await sec.json(); const cj = await course.json(); const smj = await sem.json();
    if(sj.ok) setSections(sj.data.filter(s=> !s.teacher_id || s.teacher_id===user.id));
    if(cj.ok) setCourses(cj.data);
    if(smj.ok) setSemesters(smj.data);
  }
  useEffect(()=>{ load(); }, []);

  async function createSection(e){
    e.preventDefault();
    const payload = { ...sectionForm, teacher_id: user.id };
    const res = await fetch(API('academics/sections'), { method:'POST', headers, body: JSON.stringify(payload)});
    const data = await res.json();
    if(data.ok){ setSectionForm({ course_id:'', semester_id:'', name:'A', capacity:60 }); load(); }
    else alert(data.message || data.error);
  }

  async function enroll(sectionId, studentEmail){
    try{
      // Look up student id by email
      const ures = await fetch(API('auth/find'), { method:'POST', headers, body: JSON.stringify({ email: studentEmail }) });
      const uj = await ures.json();
      if(!uj.ok || !uj.user) throw new Error('User not found');
      const res = await fetch(API(`academics/sections/${sectionId}/enrollments`), { method:'POST', headers, body: JSON.stringify({ student_id: uj.user.id })});
      const data = await res.json();
      if(!data.ok) throw new Error(data.message || data.error);
      alert('Enrolled');
    }catch(err){ alert('❌ '+err.message); }
  }

  async function addSlot(sectionId, day, start, end, room){
    const res = await fetch(API(`academics/sections/${sectionId}/timetable`), { method:'POST', headers, body: JSON.stringify({ day_of_week:day, start_time:start, end_time:end, room })});
    const data = await res.json();
    if(!data.ok) alert(data.message || data.error); else alert('Added');
  }

  const content = (
    <>
      <div className="flex justify-end mb-4">
        <button
          onClick={async ()=>{
            try{
              const res = await fetch(API(`reports/export/${user.id}`), { headers });
              if(!res.ok){ const txt = await res.text(); throw new Error(txt || 'Download failed'); }
              const blob = await res.blob();
              const url = window.URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url; a.download = 'attendance_export.csv';
              document.body.appendChild(a); a.click(); a.remove();
              window.URL.revokeObjectURL(url);
            }catch(err){ alert('❌ ' + err.message); }
          }}
          className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded text-sm"
        >
          ⬇️ Download Attendance (CSV)
        </button>
      </div>
      <div className="bg-white rounded shadow p-4 mb-6">
        <h2 className="font-semibold mb-3">Create Section</h2>
        <form onSubmit={createSection} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <select value={sectionForm.course_id} onChange={e=>setSectionForm({...sectionForm,course_id:e.target.value})} className="border p-2 rounded w-full md:col-span-4 min-w-[160px]" required>
            <option value="">Course</option>
            {courses.map(c=> <option key={c.id} value={c.id}>{c.code} - {c.title}</option>)}
          </select>
          <select value={sectionForm.semester_id} onChange={e=>setSectionForm({...sectionForm,semester_id:e.target.value})} className="border p-2 rounded w-full md:col-span-3 min-w-[140px]" required>
            <option value="">Semester</option>
            {semesters.map(s=> <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <input value={sectionForm.name} onChange={e=>setSectionForm({...sectionForm,name:e.target.value})} placeholder="Name" className="border p-2 rounded w-full md:col-span-2 min-w-[80px]" />
          <input type="number" value={sectionForm.capacity} onChange={e=>setSectionForm({...sectionForm,capacity:e.target.value})} placeholder="Capacity" className="border p-2 rounded w-full md:col-span-1 min-w-[110px]" />
          <button className="bg-blue-600 text-white px-4 py-2 rounded w-full md:w-auto md:col-span-3 whitespace-nowrap min-w-[120px]">Create</button>
        </form>
      </div>

      <div className="space-y-4">
        {sections.map(s=> (
          <div key={s.id} className="bg-white rounded shadow p-4">
            <div className="flex justify-between">
              <div>
                <div className="font-semibold">{s.course_code} - {s.course_title} ({s.name})</div>
                <div className="text-sm text-gray-600">{s.semester_name} • Capacity {s.capacity}</div>
              </div>
            </div>

            <div className="mt-4 grid md:grid-cols-2 gap-4">
              <div>
                <h3 className="font-semibold mb-2">Enroll Student</h3>
                <EnrollForm onSubmit={(email)=>enroll(s.id, email)} />
              </div>
              <div>
                <h3 className="font-semibold mb-2">Add Timetable Slot</h3>
                <SlotForm onSubmit={(day,start,end,room)=>addSlot(s.id,day,start,end,room)} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );

  if (embed) {
    return <div>{content}</div>;
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">📚 Teacher - Sections</h1>
        <div className="flex gap-2 items-center">
          <HomeButton role={user.role} />
          <button onClick={()=>{logoutUser(); window.location.href='/'}} className="px-4 py-2 bg-red-500 text-white rounded">Logout</button>
        </div>
      </div>
      {content}
    </div>
  );
}

function EnrollForm({ onSubmit }){
  const [email,setEmail] = useState('');
  return (
    <form onSubmit={(e)=>{e.preventDefault(); onSubmit(email); setEmail('');}} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
      <input value={email} onChange={e=>setEmail(e.target.value)} placeholder="student email" className="border p-2 rounded w-full sm:col-span-9" />
      <button className="bg-green-600 text-white px-4 py-2 rounded w-full sm:col-span-3">Enroll</button>
    </form>
  );
}

function SlotForm({ onSubmit }){
  const [day,setDay] = useState(1); const [start,setStart] = useState('09:00'); const [end,setEnd] = useState('10:00'); const [room,setRoom]=useState('');
  return (
    <form onSubmit={(e)=>{e.preventDefault(); onSubmit(Number(day),start,end,room);}} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
      <select value={day} onChange={e=>setDay(e.target.value)} className="border p-2 rounded w-full sm:col-span-2">
        <option value={1}>Mon</option><option value={2}>Tue</option><option value={3}>Wed</option><option value={4}>Thu</option><option value={5}>Fri</option><option value={6}>Sat</option><option value={7}>Sun</option>
      </select>
      <input type="time" value={start} onChange={e=>setStart(e.target.value)} className="border p-2 rounded w-full sm:col-span-3" />
      <input type="time" value={end} onChange={e=>setEnd(e.target.value)} className="border p-2 rounded w-full sm:col-span-3" />
      <input value={room} onChange={e=>setRoom(e.target.value)} placeholder="Room" className="border p-2 rounded w-full sm:col-span-2" />
      <button className="bg-blue-600 text-white px-4 py-2 rounded w-full sm:col-span-2">Add</button>
    </form>
  );
}
