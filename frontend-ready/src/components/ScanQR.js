import React, {useState} from 'react';
import API from '../api';

export default function ScanQR({token, onAttendanceMarked}){
  const [qr, setQr] = useState('');
  const [imei, setImei] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  async function mark(e){
    e.preventDefault();
    setLoading(true);
    setMsg('Sending...');
    try{
      const res = await fetch(API('attendance/mark'), {
        method:'POST', headers:{'Content-Type':'application/json', 'Authorization':`Bearer ${token}`},
        body: JSON.stringify({ token: qr, imei_number: imei })
      });
      const data = await res.json();
      if(data.ok) {
        setMsg('✅ Attendance recorded successfully!');
        setQr('');
        if(onAttendanceMarked) onAttendanceMarked();
      } else {
        setMsg('❌ ' + (data.message || data.error || 'Error'));
      }
    }catch(err){ 
      setMsg('❌ Error: ' + err.message); 
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={mark} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            QR Token (paste from Teacher's QR)
          </label>
          <div className="flex gap-2">
            <input 
              value={qr} 
              onChange={e=>setQr(e.target.value)} 
              placeholder="Paste token here..." 
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
            <button type="button" onClick={async ()=>{
              try{ const text = await navigator.clipboard.readText(); setQr(text || ''); }
              catch{ alert('Clipboard not accessible'); }
            }} className="px-3 py-2 bg-gray-100 rounded hover:bg-gray-200 text-sm whitespace-nowrap">Paste</button>
            <button type="button" onClick={async ()=>{
              try{ await navigator.clipboard.writeText(qr || ''); }
              catch{ alert('Unable to copy'); }
            }} className="px-3 py-2 bg-gray-100 rounded hover:bg-gray-200 text-sm whitespace-nowrap">Copy</button>
          </div>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            IMEI Number
          </label>
          <input 
            value={imei} 
            onChange={e=>setImei(e.target.value)} 
            placeholder="Enter your 15-digit IMEI number" 
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            maxLength="15"
            pattern="[0-9]{15}"
            required
          />
          <p className="text-xs text-gray-500 mt-1">Must match your registered device IMEI</p>
        </div>
        <button 
          type="submit" 
          disabled={loading || !qr.trim() || !imei.trim()}
          className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? "Marking Attendance..." : "📱 Mark Attendance"}
        </button>
      </form>
      
      {msg && (
        <div className={`p-3 rounded-lg text-sm ${
          msg.includes('✅') ? 'bg-green-100 text-green-800' : 
          msg.includes('❌') ? 'bg-red-100 text-red-800' : 
          'bg-blue-100 text-blue-800'
        }`}>
          {msg}
        </div>
      )}
      
      <div className="text-xs text-gray-500 bg-gray-50 p-3 rounded-lg">
        <p><strong>💡 Tip:</strong> Open the Teacher dashboard, generate a QR token, then copy and paste it here.</p>
      </div>
    </div>
  );
}
