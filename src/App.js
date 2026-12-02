import React, { useState, useEffect } from 'react';
import axios from 'axios';

// Separate Dashboard Components Import cheyyuka
import TouristDashboard from './components/TouristDashboard';
import FishermanDashboard from './components/FishermanDashboard';
// import FishermanDashboard from './components/FishermanDashboardTest';
import AuthorityDashboard from './components/AuthorityDashboard';
import LandingPage from './components/LandingPage';


function App() {
  const [userRole, setUserRole] = useState(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [formData, setFormData] = useState({ username: '', password: '', role: 'tourist' });
  const [position, setPosition] = useState([10.8505, 76.2711]);
  const [data, setData] = useState(null);
  const [logs, setLogs] = useState([]);
  const [broadcast, setBroadcast] = useState(null);
  const [broadcastInput, setBroadcastInput] = useState("");
  useEffect(() => {
    const storedRole = localStorage.getItem('userRole');
    if (storedRole === 'tourist' || storedRole === 'fisherman' || storedRole === 'authority') {
      setUserRole(storedRole);
    }
  }, []);

  const handleSOS = async () => {
    if (!data) return;
    try {
      await axios.post("http://127.0.0.1:8000/send-sos", {
        username: formData.username,
        role: userRole,
        location: data.location,
        status: data.status
      });
      alert("🚨 SOS Signal Sent to Authority!");
    } catch (err) { alert("SOS Failed!"); }
  };

  useEffect(() => {
    const handleGlobalSOS = () => {
      handleSOS();
    };
    window.addEventListener('triggerGlobalSOS', handleGlobalSOS);
    return () => window.removeEventListener('triggerGlobalSOS', handleGlobalSOS);
  }, [data]);

  useEffect(() => {
    const checkAlerts = async () => {
      try {
        const res = await axios.get("http://127.0.0.1:8000/get-latest-alert");
        if (res.data) setBroadcast(res.data.message);
      } catch (err) { console.log("No alerts found"); }
    };
    const timer = setInterval(checkAlerts, 10000);
    checkAlerts();
    return () => clearInterval(timer);
  }, []);

  const handleAuth = async () => {
    const endpoint = isRegistering ? "register" : "login";
    
    // Add phone validation for registration
    if (isRegistering && formData.phone_number) {
      const cleanPhone = formData.phone_number.replace(/[\s-]/g, "");
      const phoneRegex = /^[+]?[0-9]{10}$/;
      if (!phoneRegex.test(cleanPhone)) {
        alert("Please enter a valid 10-digit phone number!");
        return;
      }
    }

    try {
      const res = await axios.post(`http://127.0.0.1:8000/${endpoint}`, formData);
      console.log("Backend Response:", res.data); // Console-il response check cheyyaam

      if (res.data && res.data.success) {
        if (isRegistering) {
          alert("Registration Successful!");
          setIsRegistering(false);
        } else {
          // Store full user info on successful login
          localStorage.setItem('username', res.data.user.username);
          localStorage.setItem('userRole', res.data.user.role);
          localStorage.setItem('displayName', res.data.user.displayName || '');
          localStorage.setItem('phone', res.data.user.phone || '');
          localStorage.setItem('address', res.data.user.address || '');
          localStorage.setItem('location', res.data.user.location || '');
          setUserRole(res.data.user.role);
          alert(`Welcome ${res.data.user.displayName || res.data.user.username}`);
        }
      } else {
        // Backend ayakkunna exact message alert-il varum
        alert("Backend Message: " + (res.data ? res.data.message : "Invalid response from server"));
      }
    } catch (err) {
      console.error(err);
      alert("Server Connection Failed! Check if FastAPI is running.");
    }
  };
  const fetchSafety = async (lat, lng) => {
    try {
      const response = await axios.get(`http://127.0.0.1:8000/predict-live?lat=${lat}&lon=${lng}`);
      setData(response.data);
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(`Status is ${response.data.status}`));
    } catch (error) { console.error("Error"); }
  };

  const sendBroadcast = async () => {
    if (!broadcastInput) return alert("Enter message");
    try {
      await axios.post("http://127.0.0.1:8000/send-broadcast", { message: broadcastInput });
      alert("Broadcast Sent!");
      setBroadcastInput("");
    } catch (err) { alert("Error"); }
  };

  const fetchLogs = async () => {
    try {
      const res = await axios.get("http://127.0.0.1:8000/get-history");
      setLogs(res.data);
    } catch (err) { console.error("Error"); }
  };

  // --- MAIN RENDER LOGIC ---
  if (!userRole) {
    // Show Landing Page when not logged in
    return (
      <LandingPage
        handleAuth={handleAuth}
        formData={formData}
        setFormData={setFormData}
        isRegistering={isRegistering}
        setIsRegistering={setIsRegistering}
        onLoginSuccess={() => {}}
      />
    );
  }

  // Dashboard with its own sidebar navigation (Fisherman / Authority / Tourist)
  if (userRole === 'fisherman' || userRole === 'authority' || userRole === 'tourist') {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-color)' }}>
        {/* Global Alert Bar */}
        {broadcast && (
          <div style={{ background: '#ff0000', color: 'white', padding: '10px', position: 'relative', zIndex: 2000 }}>
            <marquee>⚠️ <b>OFFICIAL ALERT:</b> {broadcast}</marquee>
          </div>
        )}

        {/* Global Toolbar (Emergency + Logout) */}
        <div style={{ position: 'fixed', top: broadcast ? '50px' : '20px', right: '20px', zIndex: 3000, display: 'flex', gap: '15px', alignItems: 'center' }}>

          <button
            onClick={() => {
              localStorage.removeItem('username');
              localStorage.removeItem('userRole');
              setUserRole(null);
              setData(null);
              setFormData({ username: '', password: '', role: 'tourist' });
            }}
            className="logout-btn"
            style={{
              background: 'white',
              color: '#475569',
              border: '1px solid #e2e8f0',
              padding: '10px 20px',
              borderRadius: '12px',
              cursor: 'pointer',
              fontWeight: '700',
              boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            Logout 👋
          </button>
          
          <style>{`
            @keyframes pulse-emergency {
              0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(255, 71, 87, 0.7); }
              70% { transform: scale(1.05); box-shadow: 0 0 0 15px rgba(255, 71, 87, 0); }
              100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(255, 71, 87, 0); }
            }
          `}</style>
        </div>

        {userRole === 'tourist' && <TouristDashboard data={data} btn={btn} />}
        {userRole === 'fisherman' && <FishermanDashboard data={data} btn={btn} />}
        {userRole === 'authority' && (
          <div style={{ padding: '20px' }}>
            <AuthorityDashboard
              broadcastInput={broadcastInput}
              setBroadcastInput={setBroadcastInput}
              sendBroadcast={sendBroadcast}
              fetchLogs={fetchLogs}
              logs={logs}
              btn={btn}
            />
          </div>
        )}
      </div>
    );
  }
}

const inp = { width: '100%', padding: '12px', marginBottom: '15px', borderRadius: '8px', border: '1px solid #ddd' };
const btn = { width: '100%', padding: '12px', background: '#0056b3', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' };

export default App;
